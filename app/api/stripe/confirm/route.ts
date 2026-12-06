import { db, json, SECRET, stripe, stripeConfigured, type PayoutInfo } from "@/lib/server";
import { recordFromSession } from "../record";

/** Called when the donor returns from Checkout. Idempotent with the webhook. */
export async function POST(req: Request) {
  if (!stripeConfigured || !SECRET) return json({ ok: false }, 400);
  const { sessionId, campaignId } = (await req.json().catch(() => ({}))) as { sessionId?: string; campaignId?: string };
  if (!sessionId || !campaignId) return json({ ok: false }, 400);
  const { data } = await db().rpc("server_campaign_payout", { p_secret: SECRET, p_campaign: campaignId });
  const account = (data as PayoutInfo | null)?.account;
  if (!account) return json({ ok: false }, 404);
  const session = await stripe().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: account });
  if (session.metadata?.campaign !== campaignId) return json({ ok: false }, 400);
  const ok = await recordFromSession(session);
  return json({ ok }, ok ? 200 : 202);
}
