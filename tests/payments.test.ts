import assert from "node:assert/strict";
import test from "node:test";
import type Stripe from "stripe";
import { PaymentError } from "../lib/payment-validation";
import { createPaymentWebhook, dispatchPaymentEvent } from "../lib/payment-webhook";

const event = (type: string, object: unknown, extra: Record<string, unknown> = {}) => ({
  id: "evt_test", type, account: "acct_student", livemode: false, data: { object }, ...extra,
} as Stripe.Event);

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
  const handler = createPaymentWebhook({ configured: () => true, verify: async () => event("account.updated", { id: "acct_student" }),
    handle: async () => { if (fail) throw new Error("unavailable"); saved++; } });
  const req = () => new Request("https://example.test/webhook", { method: "POST", headers: { "stripe-signature": "sig" }, body: "signed-body" });
  assert.equal((await handler(req())).status, 500);
  fail = false;
  assert.equal((await handler(req())).status, 200); assert.equal(saved, 1);
});

test("account updates are scoped to their account and environment", async () => {
  const seen: string[] = [];
  const handlers = { account: async (id: string) => { seen.push(id); } };
  await dispatchPaymentEvent(event("account.updated", { id: "acct_student" }), false, handlers);
  await dispatchPaymentEvent(event("checkout.session.completed", {}), false, handlers);
  assert.deepEqual(seen, ["acct_student"]);
  await assert.rejects(dispatchPaymentEvent(event("account.updated", { id: "acct_student" }, { livemode: true }), false, handlers), PaymentError);
  await assert.rejects(dispatchPaymentEvent(event("account.updated", { id: "acct_other" }), false, handlers), PaymentError);
});
