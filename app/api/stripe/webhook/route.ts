import type Stripe from "stripe";
import { db, json, SECRET, stripe } from "@/lib/server";
import { recordFromSession } from "../record";

/**
 * Stripe Connect webhook. Add this endpoint in Stripe as a "Connected accounts" endpoint
 * listening for checkout.session.completed and account.updated.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !process.env.STRIPE_SECRET_KEY) return json({ error: "not configured" }, 503);
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), sig, secret);
  } catch {
    return json({ error: "bad signature" }, 400);
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await recordFromSession(event.data.object as Stripe.Checkout.Session);
  }
  if (event.type === "account.updated") {
    const acct = event.data.object as Stripe.Account;
    const user = acct.metadata?.frensheap_user;
    if (user) await db().rpc("server_set_payout_account", { p_secret: SECRET, p_user: user, p_account: acct.id, p_enabled: Boolean(acct.charges_enabled) });
  }
  return json({ received: true });
}
