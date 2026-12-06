import type Stripe from "stripe";
import { db, SECRET } from "@/lib/server";

/** Records a paid Checkout session as a donation (no-op if already recorded). */
export async function recordFromSession(s: Stripe.Checkout.Session) {
  if (s.payment_status !== "paid") return false;
  const m = s.metadata ?? {};
  if (!m.campaign) return false;
  const { error } = await db().rpc("record_donation", {
    p_secret: SECRET,
    p_session: s.id,
    p_campaign: m.campaign,
    p_donor: m.donor || null,
    p_amount_cents: Number(m.amount),
    p_tip_cents: Number(m.tip || 0),
    p_anonymous: m.anonymous === "1",
    p_message: m.message || null,
  });
  return !error;
}
