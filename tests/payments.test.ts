import assert from "node:assert/strict";
import test from "node:test";
import type Stripe from "stripe";
import { PaymentError } from "../lib/payment-validation";
import { createPaymentWebhook, dispatchPaymentEvent, dispatchThinEvent, isThinPayload, type Incoming } from "../lib/payment-webhook";

const event = (type: string, object: unknown, extra: Record<string, unknown> = {}) => ({
  id: "evt_test", type, account: "acct_partner", livemode: false, data: { object }, ...extra,
} as Stripe.Event);
const snap = (e: Stripe.Event): Incoming => ({ kind: "snapshot", event: e });

test("webhook requires configuration and verified signature before dispatch", async () => {
  let handled = false;
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => { throw new Error("bad signature"); }, handle: async () => { handled = true; } });
  assert.equal((await handler(new Request("https://example.test", { method: "POST", headers: { "stripe-signature": "bad" }, body: "raw" }))).status, 400);
  assert.equal((await handler(new Request("https://example.test", { method: "POST", body: "raw" }))).status, 400);
  assert.equal(handled, false);
  const disabled = createPaymentWebhook({ configured: () => false, verify: async () => { throw new Error("must not verify"); }, handle: async () => {} });
  assert.equal((await disabled(new Request("https://example.test", { method: "POST" }))).status, 503);
});

test("webhook does not acknowledge storage failures, and succeeds on retry", async () => {
  let fail = true; let saved = 0;
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => snap(event("account.updated", { id: "acct_partner" })),
    handle: async () => { if (fail) throw new Error("unavailable"); saved++; } });
  const req = () => new Request("https://example.test/webhook", { method: "POST", headers: { "stripe-signature": "sig" }, body: "signed-body" });
  assert.equal((await handler(req())).status, 500);
  fail = false;
  assert.equal((await handler(req())).status, 200); assert.equal(saved, 1);
});

test("account updates are scoped to their account and environment", async () => {
  const seen: string[] = [];
  const handlers = { account: async (id: string) => { seen.push(id); } };
  await dispatchPaymentEvent(event("account.updated", { id: "acct_partner" }), false, handlers);
  await dispatchPaymentEvent(event("checkout.session.completed", {}), false, handlers);
  assert.deepEqual(seen, ["acct_partner"]);
  await assert.rejects(dispatchPaymentEvent(event("account.updated", { id: "acct_partner" }, { livemode: true }), false, handlers), PaymentError);
  await assert.rejects(dispatchPaymentEvent(event("account.updated", { id: "acct_other" }), false, handlers), PaymentError);
});

test("payout failures refresh the partner's account; thin v2 account events refetch by related object", async () => {
  const seen: string[] = [];
  const handlers = { account: async (id: string) => { seen.push(id); } };
  await dispatchPaymentEvent(event("payout.failed", { id: "po_1" }), false, handlers);
  await dispatchThinEvent({ kind: "thin", id: "evt_v2", type: "v2.core.account[configuration.merchant].capability_status_updated", livemode: false, relatedId: "acct_partner" }, false, handlers);
  await dispatchThinEvent({ kind: "thin", id: "evt_v2b", type: "v2.core.account[requirements].updated", livemode: false, relatedId: "acct_partner" }, false, handlers);
  await dispatchThinEvent({ kind: "thin", id: "evt_v2c", type: "v2.core.account.updated", livemode: false, relatedId: "acct_partner" }, false, handlers);
  await dispatchThinEvent({ kind: "thin", id: "evt_other", type: "v2.billing.meter.error_report_triggered", livemode: false, relatedId: "mtr_1" }, false, handlers);
  assert.deepEqual(seen, ["acct_partner", "acct_partner", "acct_partner", "acct_partner"]);
  await assert.rejects(dispatchThinEvent({ kind: "thin", id: "e", type: "v2.core.account.updated", livemode: true, relatedId: "acct_partner" }, false, handlers), PaymentError);
  assert.equal(isThinPayload(JSON.stringify({ object: "v2.core.event", id: "evt" })), true);
  assert.equal(isThinPayload(JSON.stringify({ object: "event", id: "evt" })), false);
  assert.equal(isThinPayload("not json"), false);
});

test("webhook skips events it already handled and records new ones only after success", async () => {
  const done = new Set<string>(); let handled = 0;
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => snap(event("payment_intent.succeeded", {}, { id: "evt_once" })),
    handle: async () => { handled++; }, seen: async (id) => done.has(id), done: async (id) => { done.add(id); } });
  const req = () => new Request("https://example.test/webhook", { method: "POST", headers: { "stripe-signature": "sig" }, body: "b" });
  assert.equal((await handler(req())).status, 200);
  assert.equal((await handler(req())).status, 200);
  assert.equal(handled, 1);
  const failing = createPaymentWebhook({ configured: () => true, verify: async () => snap(event("payment_intent.succeeded", {}, { id: "evt_fail" })),
    handle: async () => { throw new Error("db down"); }, seen: async (id) => done.has(id), done: async (id) => { done.add(id); } });
  assert.equal((await failing(req())).status, 500);
  assert.equal(done.has("evt_fail"), false, "a failed event stays retryable");
});
