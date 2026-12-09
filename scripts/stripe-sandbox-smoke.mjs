import Stripe from "stripe";

// Explicit opt-in only. Never accept live credentials or print key material.
const key = process.env.STRIPE_SECRET_KEY ?? "";
if (!/^(sk|rk|rkcs)_test_/.test(key)) throw new Error("A test-mode server key is required");
const stripe = new Stripe(key, { apiVersion: "2026-11-18.endive", maxNetworkRetries: 1, timeout: 15000 });
const account = await stripe.accounts.retrieve();
const balance = await stripe.balance.retrieve();
if (balance.livemode) throw new Error("Refusing a live account");
console.log("SANDBOX_ACCESS", JSON.stringify({ account: account.id, testMode: !balance.livemode, balanceReadable: true }));
