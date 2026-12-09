import type Stripe from "stripe";
import { db, SECRET, stripe } from "@/lib/server";
import { PaymentError, sessionRequest, settleSession, stripeId, validatePayment, type CheckoutIntent, type SessionContext } from "@/lib/payment-validation";

export interface RecorderDependencies {
  database(): { rpc(name: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: unknown }> };
  client(): Stripe;
  secret(): string;
}
const dependencies: RecorderDependencies = { database: db, client: stripe, secret: () => SECRET };

export async function checkoutIntent(query: { requestId?: string; sessionId?: string; paymentIntentId?: string }, deps = dependencies): Promise<CheckoutIntent | null> {
  const { data, error } = await deps.database().rpc("server_get_checkout", {
    p_secret: deps.secret(), p_request: query.requestId ?? null, p_session: query.sessionId ?? null, p_payment_intent: query.paymentIntentId ?? null,
  });
  if (error) throw new Error("Could not load donation checkout");
  return data as CheckoutIntent | null;
}

export async function paymentLifecycle(input: { account: string; paymentIntentId: string; eventId: string; kind: "refund" | "dispute" | "failed"; objectId: string; status: string; amountCents: number }, deps = dependencies) {
  const { error } = await deps.database().rpc("server_payment_lifecycle", {
    p_secret: deps.secret(), p_account: input.account, p_payment_intent: input.paymentIntentId, p_event: input.eventId,
    p_kind: input.kind, p_object_id: input.objectId, p_status: input.status, p_amount_cents: input.amountCents,
  });
  if (error) throw new Error("Could not update donation payment status");
}

/** Database failures propagate: acknowledging a failed record would suppress Stripe retries. */
export async function recordFromSession(session: Stripe.Checkout.Session, context: SessionContext, deps = dependencies) {
  return settleSession(session, context, {
    lookup: (requestId) => checkoutIntent({ requestId }, deps),
    record: async (intent, sessionId, paymentIntentId, eventId) => {
      const { error } = await deps.database().rpc("server_record_checkout", {
        p_secret: deps.secret(), p_request: intent.request_id, p_session: sessionId, p_payment_intent: paymentIntentId, p_event: eventId,
      });
      if (error) throw new Error("Could not record donation payment");
    },
    fail: async (intent, sessionId, paymentIntentId, eventId) => {
      const { error } = await deps.database().rpc("server_link_checkout", {
        p_secret: deps.secret(), p_request: intent.request_id, p_session: sessionId, p_payment_intent: paymentIntentId,
      });
      if (error) throw new Error("Could not link donation payment");
      if (eventId) await paymentLifecycle({ account: intent.stripe_account_id, paymentIntentId, eventId, kind: "failed", objectId: sessionId, status: "failed", amountCents: 0 }, deps);
    },
  });
}

/** Recover a reversal delivered before checkout.session.completed. */
export async function intentForPayment(paymentIntentId: string, account: string, livemode: boolean, knownPayment?: Stripe.PaymentIntent, deps = dependencies) {
  const payment = knownPayment ?? await deps.client().paymentIntents.retrieve(paymentIntentId, {}, { stripeAccount: account });
  const requestId = payment.metadata?.fellowsheap_checkout;
  if (!requestId) return null;
  const intent = await checkoutIntent({ paymentIntentId }, deps) ?? await checkoutIntent({ requestId }, deps);
  if (!intent) throw new Error("Donation checkout is not ready to reconcile");
  validatePayment(payment, intent, account, livemode);
  if (!intent.payment_intent_id || intent.status === "pending" || intent.status === "failed") {
    const session = intent.stripe_session_id
      ? await deps.client().checkout.sessions.retrieve(intent.stripe_session_id, {}, { stripeAccount: account })
      : (await deps.client().checkout.sessions.list({ payment_intent: paymentIntentId, limit: 5 }, { stripeAccount: account })).data.find((s) => sessionRequest(s) === intent.request_id);
    if (!session || stripeId(session.payment_intent) !== paymentIntentId) throw new Error("Donation checkout is not ready to reconcile");
    const result = await recordFromSession(session, { account, livemode }, deps);
    if (result.status !== "confirmed") throw new Error("Donation payment is not ready to reconcile");
  }
  return intent;
}

/** Read canonical Stripe objects so out-of-order snapshots cannot undo a newer reversal. */
export async function reconcileRefund(chargeId: string, account: string, eventId: string, livemode: boolean, deps = dependencies) {
  const charge = await deps.client().charges.retrieve(chargeId, { expand: ["payment_intent"] }, { stripeAccount: account });
  const paymentIntentId = stripeId(charge.payment_intent);
  if (!paymentIntentId) return;
  const expanded = typeof charge.payment_intent === "object" && charge.payment_intent ? charge.payment_intent : undefined;
  const intent = await intentForPayment(paymentIntentId, account, livemode, expanded, deps);
  if (!intent) return;
  const total = intent.amount_cents + intent.tip_cents;
  if (charge.livemode !== livemode || charge.currency !== "usd" || charge.amount !== total
    || !Number.isSafeInteger(charge.amount_refunded) || charge.amount_refunded < 0 || charge.amount_refunded > total) throw new PaymentError("Refund does not match this donation", 409);
  await paymentLifecycle({ account, paymentIntentId, eventId, kind: "refund", objectId: charge.id,
    status: charge.refunded ? "refunded" : "partially_refunded", amountCents: charge.amount_refunded }, deps);
}

export async function reconcileDispute(disputeId: string, account: string, eventId: string, livemode: boolean, deps = dependencies) {
  const dispute = await deps.client().disputes.retrieve(disputeId, {}, { stripeAccount: account });
  const paymentIntentId = stripeId(dispute.payment_intent);
  if (!paymentIntentId) return;
  const intent = await intentForPayment(paymentIntentId, account, livemode, undefined, deps);
  if (!intent) return;
  if (!Number.isSafeInteger(dispute.amount) || dispute.amount < 0 || dispute.amount > intent.amount_cents + intent.tip_cents
    || dispute.currency !== "usd" || dispute.livemode !== livemode) throw new PaymentError("Dispute does not match this donation", 409);
  await paymentLifecycle({ account, paymentIntentId, eventId, kind: "dispute", objectId: dispute.id,
    status: dispute.status, amountCents: dispute.amount }, deps);
}

export function routeError(error: unknown, fallback: string) {
  return { body: { error: error instanceof PaymentError ? error.message : fallback,
    ...(error instanceof PaymentError && error.code ? { code: error.code } : {}) }, status: error instanceof PaymentError ? error.status : 500 };
}
