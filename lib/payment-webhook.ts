import type Stripe from "stripe";
import { PaymentError } from "./payment-validation";

interface EventHandlers {
  account(accountId: string): Promise<unknown>;
}

/** Booking events are handled before this; the only other event we act on is a connected account update. */
export async function dispatchPaymentEvent(event: Stripe.Event, livemode: boolean, handlers: EventHandlers) {
  if (event.livemode !== livemode) throw new PaymentError("Webhook environment does not match", 409);
  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    if (!account.id.startsWith("acct_") || (event.account && event.account !== account.id)) throw new PaymentError("Webhook account does not match", 409);
    await handlers.account(account.id);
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
