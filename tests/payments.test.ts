import assert from "node:assert/strict";
import test from "node:test";
import type Stripe from "stripe";
import { checkoutInput, PaymentError, settleSession, validateSession, type CheckoutIntent } from "../lib/payment-validation";
import { createPaymentWebhook, dispatchPaymentEvent } from "../lib/payment-webhook";
import { createDonationCheckout } from "../lib/payment-checkout";
import { recordFromSession, reconcileRefund, reconcileDispute, type RecorderDependencies } from "../app/api/stripe/record";

const requestId = "1704ea70-a91c-4ff4-b732-22924e4122c2";
const campaignId = "c21c3062-74fc-4d15-a611-26846b11cf6c";
const makeIntent = (patch: Partial<CheckoutIntent> = {}): CheckoutIntent => ({
  request_id: requestId, campaign_id: campaignId, student_id: "student", stripe_account_id: "acct_student", title: "Textbooks",
  donor_id: "donor", amount_cents: 2500, tip_cents: 250, anonymous: false, message: "Good luck", livemode: false,
  stripe_session_id: "cs_test_original123", payment_intent_id: "pi_original", status: "pending", ...patch,
});
const makeSession = (patch: Partial<Stripe.Checkout.Session> = {}) => ({
  id: "cs_test_original123", object: "checkout.session", client_reference_id: requestId, metadata: { fellowsheap_checkout: requestId },
  mode: "payment", livemode: false, currency: "usd", amount_total: 2750, payment_intent: "pi_original", payment_status: "paid", status: "complete", ...patch,
} as Stripe.Checkout.Session);
const makePayment = (patch: Partial<Stripe.PaymentIntent> = {}) => ({
  id: "pi_original", object: "payment_intent", currency: "usd", amount: 2750, amount_received: 2750, status: "succeeded", livemode: false,
  metadata: { fellowsheap_checkout: requestId }, ...patch,
} as Stripe.PaymentIntent);
const event = (type: string, object: unknown, extra: Record<string, unknown> = {}) => ({
  id: "evt_test", type, account: "acct_student", livemode: false, data: { object }, ...extra,
} as Stripe.Event);
const context = { account: "acct_student", livemode: false, eventId: "evt_test" };

function recorder(patch: Partial<CheckoutIntent> = {}) {
  const intent = makeIntent(patch);
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const scopes: string[] = [];
  const records = new Set<string>();
  const state = {
    failRecord: false, failLifecycle: false, failLookup: false,
    session: makeSession(), payment: makePayment(),
    charge: { id: "ch_original", object: "charge", livemode: false, currency: "usd", amount: 2750, amount_refunded: 600, refunded: false, payment_intent: makePayment() } as Stripe.Charge,
    dispute: { id: "dp_original", object: "dispute", livemode: false, currency: "usd", amount: 2750, payment_intent: "pi_original", status: "won" } as Stripe.Dispute,
  };
  const scope = (options: { stripeAccount?: string }) => {
    assert.equal(options.stripeAccount, "acct_student");
    scopes.push(options.stripeAccount!);
  };
  const client = {
    charges: { retrieve: async (_id: string, _params: unknown, options: { stripeAccount?: string }) => { scope(options); return state.charge; } },
    disputes: { retrieve: async (_id: string, _params: unknown, options: { stripeAccount?: string }) => { scope(options); return state.dispute; } },
    paymentIntents: { retrieve: async (_id: string, _params: unknown, options: { stripeAccount?: string }) => { scope(options); return state.payment; } },
    checkout: { sessions: {
      retrieve: async (_id: string, _params: unknown, options: { stripeAccount?: string }) => { scope(options); return state.session; },
      list: async (_params: unknown, options: { stripeAccount?: string }) => { scope(options); return { data: [state.session] }; },
    } },
  } as unknown as Stripe;
  const deps: RecorderDependencies = {
    secret: () => "fixture-secret", client: () => client,
    database: () => ({ rpc: async (name, args) => {
      calls.push({ name, args });
      if (name === "server_get_checkout") {
        if (state.failLookup) return { data: null, error: { message: "unavailable" } };
        const found = args.p_request === intent.request_id || (args.p_session && args.p_session === intent.stripe_session_id) || (args.p_payment_intent && args.p_payment_intent === intent.payment_intent_id);
        return { data: found ? { ...intent } : null, error: null };
      }
      if (name === "server_record_checkout") {
        if (state.failRecord) return { data: null, error: { message: "unavailable" } };
        records.add(String(args.p_session));
        intent.stripe_session_id = String(args.p_session); intent.payment_intent_id = String(args.p_payment_intent); intent.status = "paid";
      }
      if (name === "server_link_checkout") {
        intent.stripe_session_id = String(args.p_session); intent.payment_intent_id = String(args.p_payment_intent);
      }
      if (name === "server_payment_lifecycle" && state.failLifecycle) return { data: null, error: { message: "unavailable" } };
      return { data: null, error: null };
    } }),
  };
  return { intent, calls, records, scopes, state, deps };
}

test("donation input requires exact integer cents, bounded tips, and explicit anonymous semantics", () => {
  const valid = { campaignId, amountCents: 2500, tipCents: 250, anonymous: false, message: "  Good luck  " };
  assert.deepEqual(checkoutInput(valid, false), { ...valid, anonymous: true, message: "Good luck" });
  assert.equal(checkoutInput(valid, true).anonymous, false);
  for (const amount of ["2500", 100.01, 99, 1_000_001, Infinity, NaN]) assert.throws(() => checkoutInput({ ...valid, amountCents: amount }, true), PaymentError);
  for (const tip of ["250", null, -1, 2501, 0.5]) assert.throws(() => checkoutInput({ ...valid, tipCents: tip }, true), PaymentError);
  assert.throws(() => checkoutInput({ ...valid, anonymous: "false" }, true), PaymentError);
  assert.throws(() => checkoutInput({ ...valid, message: "x".repeat(501) }, true), PaymentError);
  assert.throws(() => checkoutInput({ ...valid, campaignId: "someone-else" }, true), PaymentError);
});

test("signed session still needs exact account, environment, reference, currency, total, and payment binding", () => {
  const intent = makeIntent();
  assert.equal(validateSession(makeSession(), intent, context), "pi_original");
  for (const mismatch of [
    { currency: "eur" }, { amount_total: 2500 }, { livemode: true }, { client_reference_id: "other" },
    { id: "cs_test_other" }, { payment_intent: "pi_other" }, { metadata: { fellowsheap_checkout: campaignId } },
  ]) assert.throws(() => validateSession(makeSession(mismatch), intent, context), PaymentError);
  assert.throws(() => validateSession(makeSession(), intent, { ...context, account: "acct_other" }), PaymentError);
  assert.throws(() => validateSession(makeSession(), intent, { ...context, livemode: true }), PaymentError);
});

test("unpaid checkout remains pending and cannot create a donation", async () => {
  const f = recorder();
  assert.deepEqual(await recordFromSession(makeSession({ payment_status: "unpaid" }), context, f.deps), { status: "pending" });
  assert.equal(f.calls.some((c) => c.name === "server_record_checkout"), false);
});

test("recorded async failure stays failed on confirmation, while canonical paid status can recover it", async () => {
  const f = recorder({ status: "failed" });
  const confirmation = { account: "acct_student", livemode: false };
  assert.deepEqual(await recordFromSession(makeSession({ payment_status: "unpaid" }), confirmation, f.deps), { status: "failed" });
  assert.equal(f.calls.some((c) => c.name === "server_record_checkout"), false);
  assert.deepEqual(await recordFromSession(makeSession(), confirmation, f.deps), { status: "confirmed" });
  assert.equal(f.intent.status, "paid");
});

test("paid record uses immutable ledger fields and retry-safe session/event identifiers", async () => {
  const f = recorder({ payment_intent_id: null, stripe_session_id: null });
  await recordFromSession(makeSession(), context, f.deps);
  await recordFromSession(makeSession(), context, f.deps);
  assert.equal(f.records.size, 1);
  const write = f.calls.find((c) => c.name === "server_record_checkout")!.args;
  assert.deepEqual(write, { p_secret: "fixture-secret", p_request: requestId, p_session: "cs_test_original123", p_payment_intent: "pi_original", p_event: "evt_test" });
  assert.equal("p_amount_cents" in write, false);
  assert.equal("p_donor" in write, false);
});

test("async failure binds the payment then sends a failed lifecycle transition", async () => {
  const f = recorder({ payment_intent_id: null });
  const result = await recordFromSession(makeSession({ payment_status: "unpaid" }), { ...context, failed: true }, f.deps);
  assert.equal(result.status, "failed");
  assert.deepEqual(f.calls.map((c) => c.name), ["server_get_checkout", "server_link_checkout", "server_payment_lifecycle"]);
  const lifecycle = f.calls[2].args;
  assert.equal(lifecycle.p_account, "acct_student"); assert.equal(lifecycle.p_kind, "failed");
  assert.equal(lifecycle.p_event, "evt_test"); assert.equal(lifecycle.p_amount_cents, 0);
});

test("webhook does not acknowledge storage failures, and succeeds on retry", async () => {
  const f = recorder(); f.state.failRecord = true;
  const paymentEvent = event("checkout.session.completed", makeSession());
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => paymentEvent,
    handle: async (e) => { await recordFromSession(e.data.object as Stripe.Checkout.Session, context, f.deps); } });
  const req = () => new Request("https://example.test/webhook", { method: "POST", headers: { "stripe-signature": "test-signature" }, body: "signed-body" });
  const failed = await handler(req()); assert.equal(failed.status, 500); assert.equal(f.records.size, 0);
  f.state.failRecord = false;
  const retried = await handler(req()); assert.equal(retried.status, 200); assert.equal(f.records.size, 1);
});

test("webhook requires configuration and verified signature before dispatch", async () => {
  let handled = false;
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => { throw new Error("bad signature"); }, handle: async () => { handled = true; } });
  assert.equal((await handler(new Request("https://example.test", { method: "POST", headers: { "stripe-signature": "bad" }, body: "raw" }))).status, 400);
  assert.equal((await handler(new Request("https://example.test", { method: "POST", body: "raw" }))).status, 400);
  assert.equal(handled, false);
  const disabled = createPaymentWebhook({ configured: () => false, verify: async () => { throw new Error("must not verify"); }, handle: async () => {} });
  assert.equal((await disabled(new Request("https://example.test", { method: "POST" }))).status, 503);
});

test("Connect event dispatch rejects wrong environment/account and ignores platform charges", async () => {
  const calls: unknown[] = [];
  const handlers = {
    session: async (_s: Stripe.Checkout.Session, ctx: unknown) => { calls.push(ctx); },
    refund: async () => {}, dispute: async () => {}, account: async () => {},
  };
  await dispatchPaymentEvent(event("checkout.session.async_payment_failed", makeSession()), false, handlers);
  assert.deepEqual(calls, [{ account: "acct_student", livemode: false, eventId: "evt_test", failed: true }]);
  await dispatchPaymentEvent(event("checkout.session.completed", makeSession(), { account: undefined }), false, handlers);
  assert.equal(calls.length, 1);
  await assert.rejects(dispatchPaymentEvent(event("checkout.session.completed", makeSession(), { livemode: true }), false, handlers), PaymentError);
  await assert.rejects(dispatchPaymentEvent(event("account.updated", { id: "acct_other" }), false, handlers), PaymentError);
});

test("refund before completion recovers the paid session and applies canonical cumulative refund on the connected account", async () => {
  const f = recorder({ payment_intent_id: null, stripe_session_id: null });
  await reconcileRefund("ch_original", "acct_student", "evt_refund", false, f.deps);
  const names = f.calls.map((c) => c.name);
  assert.ok(names.indexOf("server_record_checkout") < names.indexOf("server_payment_lifecycle"));
  const update = f.calls.find((c) => c.name === "server_payment_lifecycle")!.args;
  assert.equal(update.p_amount_cents, 600); assert.equal(update.p_kind, "refund"); assert.equal(update.p_event, "evt_refund");
  assert.ok(f.scopes.length >= 2); assert.ok(f.scopes.every((a) => a === "acct_student"));
});

test("refund/dispute reconciliation fetches latest values, preserves account scoping and propagates persistence failures", async () => {
  const f = recorder({ status: "paid" });
  await reconcileRefund("ch_original", "acct_student", "evt_old_refund", false, f.deps);
  f.state.charge.amount_refunded = 2750; f.state.charge.refunded = true;
  await reconcileRefund("ch_original", "acct_student", "evt_new_refund", false, f.deps);
  await reconcileDispute("dp_original", "acct_student", "evt_old_dispute", false, f.deps);
  const updates = f.calls.filter((c) => c.name === "server_payment_lifecycle");
  assert.deepEqual(updates.map((c) => [c.args.p_kind, c.args.p_amount_cents, c.args.p_status]), [["refund", 600, "partially_refunded"], ["refund", 2750, "refunded"], ["dispute", 2750, "won"]]);
  f.state.failLifecycle = true;
  await assert.rejects(reconcileRefund("ch_original", "acct_student", "evt_retry", false, f.deps), /Could not update/);
});

test("unknown owned reference is retried, while unrelated connected-account payments are ignored", async () => {
  const f = recorder(); f.intent.request_id = campaignId;
  await assert.rejects(recordFromSession(makeSession(), context, f.deps), /not ready/);
  assert.deepEqual(await settleSession(makeSession({ metadata: {} }), context, { lookup: async () => { throw new Error("must not read"); }, record: async () => {}, fail: async () => {} }), { status: "ignored" });
});

function checkoutFixture() {
  const intent = makeIntent({ stripe_session_id: null, payment_intent_id: null });
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const creates: { params: Stripe.Checkout.SessionCreateParams; options: Stripe.RequestOptions }[] = [];
  const state = { configured: true, user: { id: "donor" } as { id: string } | null, ready: true, failLink: false,
    session: makeSession({ status: "open", payment_status: "unpaid", payment_intent: null, url: "https://checkout.stripe.com/fixture" }) };
  const client = { checkout: { sessions: {
    create: async (params: Stripe.Checkout.SessionCreateParams, options: Stripe.RequestOptions) => { creates.push({ params, options }); return state.session; },
    retrieve: async (_id: string, _params: unknown, options: Stripe.RequestOptions) => { assert.equal(options.stripeAccount, "acct_student"); return state.session; },
  } } } as unknown as Stripe;
  const handler = createDonationCheckout({
    configured: () => state.configured, mode: () => ({ livemode: false }), secret: () => "fixture-secret", user: async () => state.user,
    ready: async (accountId) => { assert.equal(accountId, "acct_student"); return { chargesEnabled: state.ready }; },
    origin: () => "https://example.test", integrationIdentifier: (id) => `fixture-${id}`, client: () => client,
    database: () => ({ rpc: async (name, args) => {
      calls.push({ name, args });
      if (name === "server_prepare_checkout") return { data: { ...intent }, error: null };
      if (name === "server_link_checkout") {
        if (state.failLink) return { data: null, error: { code: "db_unavailable" } };
        intent.stripe_session_id = String(args.p_session);
      }
      return { data: null, error: null };
    } }),
  });
  const request = (headers: Record<string, string> = {}) => new Request("https://example.test/api/stripe/checkout", {
    method: "POST", headers: { "content-type": "application/json", "idempotency-key": requestId, ...headers },
    body: JSON.stringify({ campaignId, amountCents: 2500, tipCents: 250, anonymous: false, message: "Good luck" }),
  });
  return { handler, request, state, intent, calls, creates };
}

test("checkout persists immutable intent before Stripe, scopes direct charge, and retains only the optional tip", async () => {
  const f = checkoutFixture();
  const response = await f.handler(f.request({ authorization: "Bearer fixture" }));
  assert.equal(response.status, 200);
  assert.deepEqual(f.calls.map((c) => c.name), ["server_prepare_checkout", "server_link_checkout"]);
  assert.equal(f.calls[0].args.p_donor, "donor");
  const { params, options } = f.creates[0];
  assert.equal(options.stripeAccount, "acct_student"); assert.equal(options.idempotencyKey, `donation:${requestId}`);
  assert.equal(params.payment_intent_data?.application_fee_amount, 250);
  assert.deepEqual(params.payment_intent_data?.metadata, { fellowsheap_checkout: requestId });
  assert.equal(params.line_items?.[0].price_data?.unit_amount, 2500);
  assert.equal(params.line_items?.[1].price_data?.unit_amount, 250);
  assert.equal("payment_method_types" in params, false); assert.equal("customer_email" in params, false);
});

test("checkout rejects missing configuration, invalid auth, self donations and disabled capability without creating a charge", async () => {
  const f = checkoutFixture(); f.state.configured = false;
  assert.equal((await f.handler(f.request())).status, 503); assert.equal(f.calls.length, 0);
  f.state.configured = true; f.state.user = null;
  assert.equal((await f.handler(f.request({ authorization: "Bearer invalid" }))).status, 401); assert.equal(f.calls.length, 0);
  f.state.user = { id: "student" };
  assert.equal((await f.handler(f.request())).status, 400); assert.equal(f.creates.length, 0);
  f.state.user = { id: "donor" }; f.state.ready = false;
  assert.equal((await f.handler(f.request())).status, 409); assert.equal(f.creates.length, 0);
});

test("guest intent forces anonymous and a failed session link retries with identical Stripe parameters", async () => {
  const f = checkoutFixture(); f.state.user = null; f.state.failLink = true;
  assert.equal((await f.handler(f.request())).status, 500);
  assert.equal(f.calls[0].args.p_donor, null); assert.equal(f.calls[0].args.p_anonymous, true);
  f.state.failLink = false;
  assert.equal((await f.handler(f.request())).status, 200);
  assert.deepEqual(f.creates[0], f.creates[1]);
  assert.equal((await f.handler(f.request())).status, 200); assert.equal(f.creates.length, 2);
});

test("completed pending checkout reopens its receipt, while expired/already-paid attempts have definitive recovery codes", async () => {
  const f = checkoutFixture(); f.intent.stripe_session_id = "cs_test_original123";
  f.state.session = makeSession({ status: "complete", payment_status: "unpaid" });
  const pending = await f.handler(f.request());
  assert.deepEqual(await pending.json(), { url: `https://example.test/campaign/${campaignId}?donated=cs_test_original123` });
  assert.equal(f.creates.length, 0);
  f.state.session = makeSession({ status: "expired", payment_status: "unpaid" });
  const expired = await f.handler(f.request()); assert.equal(expired.status, 409); assert.equal((await expired.json()).code, "checkout_closed");
  f.intent.status = "paid";
  const paid = await f.handler(f.request()); assert.equal(paid.status, 409); assert.equal((await paid.json()).code, "already_paid");
});
