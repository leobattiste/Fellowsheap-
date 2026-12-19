import "server-only";
import type Stripe from "stripe";
import { billingConfiguration, db, json, origin, paymentMode, SECRET, stripe, userFrom } from "@/lib/server";

/** One-time fee to become a partner, in cents. */
export const PARTNER_FEE_CENTS = 3900;
const fail = (error: string, status = 400) => json({ error }, status);

async function application(userId: string) {
  const { data } = await db().rpc("server_partner_application", { p_secret: SECRET, p_user: userId });
  return (data ?? null) as { identity_status?: string; identity_session?: string | null; fee_paid_at?: string | null } | null;
}

async function setIdentity(user: string, session: string, status: string, error: string | null = null) {
  const r = await db().rpc("server_set_identity", { p_secret: SECRET, p_user: user, p_session: session, p_status: status, p_error: error });
  if (r.error) throw new Error("Couldn't record ID check");
}

/** Step 1: start (or resume) a Stripe Identity check — government ID plus a matching selfie. */
export async function startIdentity(req: Request) {
  const user = await userFrom(req); if (!user) return fail("Sign in first", 401);
  if (!billingConfiguration().configured) return fail("ID checks aren't set up yet.", 503);
  const app = await application(user.id);
  if (app?.identity_status === "verified") return json({ verified: true });
  if (app?.identity_session && app.identity_status === "pending") {
    const old = await stripe().identity.verificationSessions.retrieve(app.identity_session);
    if (old.status === "requires_input" && old.client_secret) return json({ clientSecret: old.client_secret, publishableKey: billingConfiguration().publishableKey });
  }
  const s = await stripe().identity.verificationSessions.create({
    type: "document",
    options: { document: { require_matching_selfie: true, require_live_capture: true, allowed_types: ["driving_license", "id_card", "passport"] } },
    metadata: { user_id: user.id, kind: "partner_identity" },
    client_reference_id: user.id,
  }, { idempotencyKey: `partner-identity-${user.id}-${Date.now()}` });
  await setIdentity(user.id, s.id, "pending");
  // Opened in Stripe's modal over fittte (stripe.verifyIdentity), not a redirect.
  return json({ clientSecret: s.client_secret, publishableKey: billingConfiguration().publishableKey });
}

/** Step 2: pay the $39 partner fee (only after the ID check passes). */
export async function payFee(req: Request) {
  const user = await userFrom(req); if (!user) return fail("Sign in first", 401);
  if (!billingConfiguration().configured) return fail("Payments aren't set up yet.", 503);
  const app = await application(user.id);
  if (app?.identity_status !== "verified") return fail("Verify your ID first.", 409);
  if (app.fee_paid_at) return json({ paid: true });
  const site = origin(req);
  const s = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: PARTNER_FEE_CENTS, product_data: { name: "Partner application fee" } } }],
    metadata: { kind: "partner_fee", user_id: user.id },
    payment_intent_data: { metadata: { kind: "partner_fee", user_id: user.id } },
    client_reference_id: user.id,
    customer_email: user.email ?? undefined,
    ui_mode: "embedded_page",
    redirect_on_completion: "if_required",
    return_url: `${site}/dashboard?step=paid`,
  }, { idempotencyKey: `partner-fee-${user.id}-${PARTNER_FEE_CENTS}-${new Date().toISOString().slice(0, 13)}-embedded` });
  return json({ clientSecret: s.client_secret, publishableKey: billingConfiguration().publishableKey });
}

const REASONS: Record<string, string> = {
  document_expired: "Your ID has expired.", document_unverified_other: "We couldn't verify that ID.",
  document_type_not_supported: "That type of ID isn't supported.", selfie_face_mismatch: "Your selfie didn't match your ID photo.",
  selfie_unverified_other: "We couldn't verify your selfie.", consent_declined: "You declined the ID check.", under_supported_age: "Partners must be 18 or older.",
};

/** Webhook: ID check results and fee payments. Returns true when the event was ours. */
export async function handlePartnerEvent(event: Stripe.Event): Promise<boolean> {
  if (event.account || event.livemode !== paymentMode().livemode) return false;
  if (event.type.startsWith("identity.verification_session.")) {
    const s = event.data.object as Stripe.Identity.VerificationSession;
    const user = s.metadata?.user_id; if (!user || s.metadata?.kind !== "partner_identity") return true;
    if (event.type === "identity.verification_session.verified") await setIdentity(user, s.id, "verified");
    else if (event.type === "identity.verification_session.requires_input") {
      const code = s.last_error?.code ?? "";
      await setIdentity(user, s.id, code === "consent_declined" || !s.last_error ? "pending" : "failed", REASONS[code] ?? (s.last_error ? "We couldn't verify your ID." : null));
    } else if (event.type === "identity.verification_session.canceled") await setIdentity(user, s.id, "none");
    return true;
  }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.metadata?.kind !== "partner_fee" || !s.metadata.user_id) return false;
    if (s.payment_status !== "paid") return true;
    const r = await db().rpc("server_mark_partner_fee", { p_secret: SECRET, p_user: s.metadata.user_id, p_session: s.id });
    if (r.error) throw new Error("Couldn't record partner fee");
    return true;
  }
  return false;
}
