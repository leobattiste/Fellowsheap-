import type Stripe from "stripe";
import { checkoutInput, isUuid, PaymentError, stripeId, validateSession, type CheckoutIntent } from "./payment-validation";

interface CheckoutDependencies {
  configured(): boolean;
  mode(): { livemode: boolean };
  secret(): string;
  user(req: Request): Promise<{ id: string } | null>;
  database(): { rpc(name: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { code?: string } | null }> };
  client(): Stripe;
  ready(accountId: string): Promise<{ chargesEnabled: boolean }>;
  origin(req: Request): string;
  integrationIdentifier(requestId: string): string;
}

/** Injectable checkout service; all pricing, identity and destination fields come from the immutable ledger. */
export function createDonationCheckout(deps: CheckoutDependencies) {
  return async (req: Request) => {
    try {
      if (!deps.configured() || !deps.secret()) return Response.json({ error: "Donations are not configured yet" }, { status: 503 });
      const { livemode } = deps.mode();
      const requestId = req.headers.get("idempotency-key");
      if (!isUuid(requestId)) throw new PaymentError("Start a new donation and try again");
      const user = await deps.user(req);
      if (req.headers.has("authorization") && !user) throw new PaymentError("Sign in again before donating", 401);
      const input = checkoutInput(await req.json().catch(() => null), Boolean(user));
      const { data, error } = await deps.database().rpc("server_prepare_checkout", {
        p_secret: deps.secret(), p_request: requestId, p_campaign: input.campaignId, p_donor: user?.id ?? null,
        p_amount_cents: input.amountCents, p_tip_cents: input.tipCents, p_anonymous: input.anonymous, p_message: input.message, p_livemode: livemode,
      });
      if (error) {
        if (error.code === "23505") throw new PaymentError("This donation attempt has different details. Start a new donation.", 409);
        if (error.code === "22023") throw new PaymentError("Invalid donation details");
        if (error.code === "P0001") throw new PaymentError("This campaign cannot accept donations yet. The student may need to finish payout setup.", 409);
        throw new Error("Could not prepare donation");
      }
      const intent = data as CheckoutIntent | null;
      if (!intent?.stripe_account_id || intent.livemode !== livemode) throw new Error("Invalid donation checkout configuration");
      if (user?.id === intent.student_id) throw new PaymentError("You can't donate to your own campaign");
      if (["paid", "refunded", "partially_refunded", "disputed"].includes(intent.status)) return Response.json({ error: "This donation has already been paid", code: "already_paid", status: "confirmed" }, { status: 409 });
      const options = { stripeAccount: intent.stripe_account_id };
      const back = `${deps.origin(req)}/campaign/${intent.campaign_id}`;
      const requireReady = async () => {
        if (!(await deps.ready(intent.stripe_account_id)).chargesEnabled) throw new PaymentError("This student needs to finish payment setup. Please check back soon.", 409);
      };
      if (intent.stripe_session_id) {
        const existing = await deps.client().checkout.sessions.retrieve(intent.stripe_session_id, {}, options);
        validateSession(existing, intent, { account: intent.stripe_account_id, livemode });
        // Delayed payments lead back to the same receipt instead of risking a second charge.
        if (existing.status === "complete") return Response.json({ url: `${back}?donated=${existing.id}` });
        if (existing.status !== "open" || !existing.url) throw new PaymentError("This checkout has finished or expired. Start a new donation.", 409, "checkout_closed");
        await requireReady();
        return Response.json({ url: existing.url });
      }
      await requireReady();
      const metadata = { fellowsheap_checkout: intent.request_id };
      const session = await deps.client().checkout.sessions.create({
        mode: "payment", client_reference_id: intent.request_id, integration_identifier: deps.integrationIdentifier(intent.request_id),
        line_items: [
          { quantity: 1, price_data: { currency: "usd", unit_amount: intent.amount_cents, product_data: { name: `Donation: ${intent.title}`.slice(0, 120) } } },
          ...(intent.tip_cents ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: intent.tip_cents, product_data: { name: "Tip to Fellowsheap" } } }] : []),
        ],
        payment_intent_data: { metadata, ...(intent.tip_cents ? { application_fee_amount: intent.tip_cents } : {}) },
        submit_type: "donate", metadata, success_url: `${back}?donated={CHECKOUT_SESSION_ID}`, cancel_url: back,
      }, { ...options, idempotencyKey: `donation:${intent.request_id}` });
      if (session.livemode !== livemode || !session.url) throw new Error("Could not create donation checkout");
      const { error: linkError } = await deps.database().rpc("server_link_checkout", {
        p_secret: deps.secret(), p_request: intent.request_id, p_session: session.id, p_payment_intent: stripeId(session.payment_intent),
      });
      if (linkError) throw new Error("Could not save donation checkout");
      return Response.json({ url: session.url });
    } catch (error) {
      return Response.json({ error: error instanceof PaymentError ? error.message : "Could not start your donation. Please try again.",
        ...(error instanceof PaymentError && error.code ? { code: error.code } : {}) }, { status: error instanceof PaymentError ? error.status : 500 });
    }
  };
}
