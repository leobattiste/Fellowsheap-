import type Stripe from "stripe";
import { PaymentError, type SessionContext } from "./payment-validation";

interface EventHandlers {
  session(session: Stripe.Checkout.Session, context: SessionContext): Promise<unknown>;
  refund(chargeId: string, account: string, eventId: string, livemode: boolean): Promise<unknown>;
  dispute(disputeId: string, account: string, eventId: string, livemode: boolean): Promise<unknown>;
  account(accountId: string): Promise<unknown>;
}

/** Direct-charge events must be scoped to the immutable connected-account mapping. */
export async function dispatchPaymentEvent(event: Stripe.Event, livemode: boolean, handlers: EventHandlers) {
  if (event.livemode !== livemode) throw new PaymentError("Webhook environment does not match", 409);
  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    if (!account.id.startsWith("acct_") || (event.account && event.account !== account.id)) throw new PaymentError("Webhook account does not match", 409);
    await handlers.account(account.id);
    return;
  }
  // Platform-account payments are not part of this direct-charge integration.
  if (!event.account) return;
  if (!event.account.startsWith("acct_")) throw new PaymentError("Invalid connected account", 409);
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      await handlers.session(event.data.object as Stripe.Checkout.Session, {
        account: event.account, livemode, eventId: event.id,
        failed: event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired",
      });
      return;
    case "charge.refunded":
      await handlers.refund((event.data.object as Stripe.Charge).id, event.account, event.id, livemode);
      return;
    case "charge.dispute.created":
    case "charge.dispute.updated":
    case "charge.dispute.closed":
    case "charge.dispute.funds_withdrawn":
    case "charge.dispute.funds_reinstated":
      await handlers.dispute((event.data.object as Stripe.Dispute).id, event.account, event.id, livemode);
      return;
  }
}

interface WebhookDependencies {
  configured(): boolean;
  verify(body: string, signature: string): Promise<Stripe.Event>;
  handle(event: Stripe.Event): Promise<void>;
}

/** Keep verification failure separate from persistence failure so Stripe retries the latter. */
export function createPaymentWebhook(deps: WebhookDependencies) {
  return async (req: Request) => {
    if (!deps.configured()) return Response.json({ error: "Payments are not configured" }, { status: 503 });
    let event: Stripe.Event;
    try {
      const signature = req.headers.get("stripe-signature");
      if (!signature) return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
      event = await deps.verify(await req.text(), signature);
    } catch {
      return Response.json({ error: "Invalid webhook signature" }, { status: 400 });
    }
    try {
      await deps.handle(event);
      return Response.json({ received: true });
    } catch (error) {
      const status = error instanceof PaymentError ? error.status : 500;
      return Response.json({ error: status >= 500 ? "Payment update could not be saved" : "Webhook does not match this checkout" }, { status });
    }
  };
}
