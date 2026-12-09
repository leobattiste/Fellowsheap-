import type Stripe from "stripe";

export class PaymentError extends Error {
  constructor(message: string, public status = 400, public code?: string) { super(message); }
}

export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export const stripeId = (v: string | { id: string } | null | undefined) => typeof v === "string" ? v : v?.id ?? null;

export interface CheckoutInput {
  campaignId: string; amountCents: number; tipCents: number; anonymous: boolean; message: string | null;
}

/** No numeric coercion: a donor's immutable intent is stored before calling Stripe. */
export function checkoutInput(value: unknown, signedIn: boolean): CheckoutInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new PaymentError("Invalid donation details");
  const b = value as Record<string, unknown>;
  if (!isUuid(b.campaignId)) throw new PaymentError("Choose a valid campaign");
  if (typeof b.amountCents !== "number" || !Number.isSafeInteger(b.amountCents) || b.amountCents < 100 || b.amountCents > 1_000_000) throw new PaymentError("Enter between $1 and $10,000");
  const tip = b.tipCents === undefined ? 0 : b.tipCents;
  if (typeof tip !== "number" || !Number.isSafeInteger(tip) || tip < 0 || tip > b.amountCents) throw new PaymentError("Tip must be between zero and the donation amount");
  if (b.anonymous !== undefined && typeof b.anonymous !== "boolean") throw new PaymentError("Choose whether to donate anonymously");
  if (b.message !== undefined && typeof b.message !== "string") throw new PaymentError("Enter a valid donation message");
  const message = (b.message as string | undefined)?.trim() || null;
  if (message && message.length > 500) throw new PaymentError("Messages can be up to 500 characters");
  return { campaignId: b.campaignId, amountCents: b.amountCents, tipCents: tip, anonymous: !signedIn || b.anonymous === true, message };
}

export interface CheckoutIntent {
  request_id: string; campaign_id: string; student_id: string; stripe_account_id: string; title: string;
  donor_id: string | null; amount_cents: number; tip_cents: number; anonymous: boolean; message: string | null;
  livemode: boolean; stripe_session_id: string | null; payment_intent_id: string | null; status: string;
}

export interface SessionContext { account: string; livemode: boolean; eventId?: string | null; failed?: boolean }
export interface SettlementDependencies {
  lookup(requestId: string): Promise<CheckoutIntent | null>;
  record(intent: CheckoutIntent, sessionId: string, paymentIntentId: string, eventId: string | null): Promise<void>;
  fail(intent: CheckoutIntent, sessionId: string, paymentIntentId: string, eventId: string | null): Promise<void>;
}

export function sessionRequest(session: Stripe.Checkout.Session): string | null {
  const request = session.metadata?.fellowsheap_checkout;
  if (!request) return null; // Other payments on a connected account are not Fellowsheap donations.
  if (!isUuid(request)) throw new PaymentError("Invalid checkout reference");
  return request;
}

/** A signed Stripe event is authentic, but still needs authorization against our ledger. */
export function validateSession(session: Stripe.Checkout.Session, intent: CheckoutIntent, context: SessionContext) {
  if (context.account !== intent.stripe_account_id) throw new PaymentError("Checkout account does not match", 409);
  if (context.livemode !== intent.livemode || session.livemode !== intent.livemode) throw new PaymentError("Checkout environment does not match", 409);
  if (sessionRequest(session) !== intent.request_id || session.client_reference_id !== intent.request_id) throw new PaymentError("Checkout reference does not match", 409);
  if (!session.id || (intent.stripe_session_id && session.id !== intent.stripe_session_id)) throw new PaymentError("Checkout session does not match", 409);
  if (session.mode !== "payment" || session.currency !== "usd" || session.amount_total !== intent.amount_cents + intent.tip_cents) throw new PaymentError("Checkout amount or currency does not match", 409);
  const paymentIntentId = stripeId(session.payment_intent);
  if (intent.payment_intent_id && paymentIntentId !== intent.payment_intent_id) throw new PaymentError("Checkout payment does not match", 409);
  return paymentIntentId;
}

export async function settleSession(session: Stripe.Checkout.Session, context: SessionContext, deps: SettlementDependencies) {
  const requestId = sessionRequest(session);
  if (!requestId) return { status: "ignored" as const };
  const intent = await deps.lookup(requestId);
  if (!intent) throw new Error("Donation checkout is not ready to reconcile");
  const paymentIntentId = validateSession(session, intent, context);
  if (session.payment_status === "paid") {
    if (session.status !== "complete" || !paymentIntentId) throw new PaymentError("Paid checkout is incomplete", 409);
    await deps.record(intent, session.id, paymentIntentId, context.eventId ?? null);
    return { status: "confirmed" as const };
  }
  if (context.failed || intent.status === "failed" || session.status === "expired") {
    if (paymentIntentId) await deps.fail(intent, session.id, paymentIntentId, context.eventId ?? null);
    return { status: "failed" as const };
  }
  return { status: "pending" as const };
}

export function validatePayment(payment: Stripe.PaymentIntent, intent: CheckoutIntent, account: string, livemode: boolean) {
  if (account !== intent.stripe_account_id || livemode !== intent.livemode || payment.livemode !== intent.livemode) throw new PaymentError("Payment account or environment does not match", 409);
  if (payment.metadata?.fellowsheap_checkout !== intent.request_id || payment.currency !== "usd" || payment.amount !== intent.amount_cents + intent.tip_cents) throw new PaymentError("Payment details do not match", 409);
  if (intent.payment_intent_id && payment.id !== intent.payment_intent_id) throw new PaymentError("Payment does not match", 409);
}
