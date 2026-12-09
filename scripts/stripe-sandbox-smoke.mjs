import Stripe from "stripe";
import assert from "node:assert/strict";

// Explicit opt-in only. Never accept live credentials or print key material.
const key = process.env.STRIPE_SECRET_KEY ?? "";
if (!/^(sk|rk|rkcs)_test_/.test(key)) throw new Error("A test-mode server key is required");
const stripe = new Stripe(key, { apiVersion: "2026-11-18.endive", maxNetworkRetries: 1, timeout: 15000 });
const report = [];
async function check(name, action) {
  try {
    const result = await action();
    report.push({ name, passed: true, ...result });
    return result;
  } catch (error) {
    // SDK error objects can contain request details; never serialize the object.
    report.push({ name, passed: false, type: error.type ?? error.name, code: error.code, status: error.statusCode,
      reason: String(error.message).replace(/(?:sk|rk|rkcs|pk)_(?:test|live)_\S+/g, "[redacted]").slice(0, 400) });
    return null;
  }
}

await check("sandbox_access", async () => {
  const account = await stripe.accounts.retrieve();
  const balance = await stripe.balance.retrieve();
  assert.equal(balance.livemode, false, "Refusing a live account");
  return { account: account.id, testMode: true, balanceReadable: true };
});
if (!report[0].passed) {
  console.log("SANDBOX_CHECKS", JSON.stringify(report));
  process.exitCode = 1;
} else if (process.env.STRIPE_SMOKE_CONNECT === "true") {
  const owned = await check("connect_account_create", async () => {
    const account = await stripe.v2.core.accounts.create({
      contact_email: "fellowsheap-stripe-smoke@example.test", dashboard: "express",
      identity: { country: "US", entity_type: "individual" },
      configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
      defaults: { currency: "usd", responsibilities: { fees_collector: "stripe", losses_collector: "stripe" },
        profile: { product_description: "Personal fundraising for college essentials on Fellowsheap", business_url: "https://www.fellowsheap.com" } },
      metadata: { fellowsheap_test: "launch_smoke_20261209" },
    }, { idempotencyKey: "fellowsheap-launch-smoke-20261209-account-v1" });
    assert.equal(account.livemode, false);
    return { account: account.id };
  });
  if (owned) {
    const account = owned.account;
    await check("hosted_onboarding_link", async () => {
      const link = await stripe.v2.core.accountLinks.create({ account, use_case: { type: "account_onboarding", account_onboarding: {
        refresh_url: "https://www.fellowsheap.com/fundraise/payouts?payouts=refresh", return_url: "https://www.fellowsheap.com/fundraise/payouts?payouts=done",
      } } });
      assert.equal(new URL(link.url).protocol, "https:");
      return { generated: true };
    });
    await check("embedded_payout_session", async () => {
      const session = await stripe.accountSessions.create({ account, components: {
        notification_banner: { enabled: true }, account_onboarding: { enabled: true }, account_management: { enabled: true },
        payouts: { enabled: true, features: { standard_payouts: true, edit_payout_schedule: true, external_account_collection: true } },
      } });
      assert.ok(session.client_secret);
      return { generated: true };
    });
    await check("connected_balance_and_history", async () => {
      const options = { stripeAccount: account };
      const balance = await stripe.balance.retrieve({}, options);
      assert.equal(balance.livemode, false);
      const payouts = await stripe.payouts.list({ limit: 5 }, options);
      assert.ok(payouts.data.every(p => !p.livemode));
      return { readable: true };
    });
    await check("direct_checkout_creation", async () => {
      const session = await stripe.checkout.sessions.create({ mode: "payment", submit_type: "donate",
        line_items: [ { quantity: 1, price_data: { currency: "usd", unit_amount: 1000, product_data: { name: "Sandbox student donation" } } } ],
        success_url: "https://www.fellowsheap.com/fundraise/payouts", cancel_url: "https://www.fellowsheap.com/fundraise/payouts",
      }, { stripeAccount: account, idempotencyKey: "fellowsheap-launch-smoke-20261209-checkout-v1" });
      assert.equal(session.livemode, false);
      assert.ok(session.url);
      await stripe.checkout.sessions.expire(session.id, {}, { stripeAccount: account });
      return { createdAndExpired: true };
    });
  }
  console.log("SANDBOX_CHECKS", JSON.stringify(report));
} else {
  console.log("SANDBOX_CHECKS", JSON.stringify(report));
}
