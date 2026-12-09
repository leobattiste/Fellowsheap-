import { json, SECRET, stripe, paymentMode, billingConfiguration } from "@/lib/server";
import { isUuid, PaymentError } from "@/lib/payment-validation";
import { checkoutIntent, recordFromSession, routeError } from "../record";

/** Reconcile a return visit; webhooks also confirm payments when the donor never returns. */
export async function POST(req: Request) {
  try {
    if (!billingConfiguration().configured) return json({ error: "Donations are not configured yet" }, 503);
    const { livemode } = paymentMode();
    if (!SECRET) return json({ error: "Donations are not configured yet" }, 503);
    const body = await req.json().catch(() => null) as { sessionId?: unknown; campaignId?: unknown } | null;
    if (!body || typeof body.sessionId !== "string" || !/^cs_[a-zA-Z0-9_]{8,240}$/.test(body.sessionId) || !isUuid(body.campaignId)) throw new PaymentError("Invalid donation confirmation");
    const intent = await checkoutIntent({ sessionId: body.sessionId });
    if (!intent || intent.campaign_id !== body.campaignId || intent.livemode !== livemode) throw new PaymentError("Donation checkout not found", 404);
    const session = await stripe().checkout.sessions.retrieve(body.sessionId, {}, { stripeAccount: intent.stripe_account_id });
    const result = await recordFromSession(session, { account: intent.stripe_account_id, livemode, failed: intent.status === "failed" });
    if (result.status === "ignored") throw new PaymentError("Donation checkout not found", 404);
    return json({ ...result, ...(result.status === "confirmed" ? { amountCents: intent.amount_cents } : {}) }, result.status === "pending" ? 202 : 200);
  } catch (error) {
    const result = routeError(error, "Could not confirm your donation yet. Please try again.");
    return json(result.body, result.status);
  }
}
