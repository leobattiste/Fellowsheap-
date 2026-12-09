import "server-only";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { createHash, randomBytes } from "node:crypto";

/*
 * Server helpers for API routes. The Supabase client uses the public key; privileged
 * database functions additionally require SERVER_SECRET, which only this server knows.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const SECRET = process.env.SERVER_SECRET ?? "";

export function db() {
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The signed-in user behind the request's Bearer token, or null. */
export async function userFrom(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

export function billingConfiguration() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  const mode = process.env.STRIPE_MODE;
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? process.env.STRIPE_PUBLISHABLE_KEY ?? null;
  const livemode = mode === "live" ? true : mode === "sandbox" ? false : null;
  const keyMode = /^(sk|rk)_live_/.test(key) ? true : /^(sk|rk|rkcs)_test_/.test(key) ? false : null;
  let error: string | null = null;
  if (livemode === null) error = "Stripe mode must be explicitly configured.";
  else if (keyMode === null) error = "A Stripe server key is required.";
  else if (keyMode !== livemode) error = "Stripe key and mode do not match.";
  else if (!SECRET) error = "Payment recording is not configured.";
  else if (publishableKey && !publishableKey.startsWith(livemode ? "pk_live_" : "pk_test_")) error = "Stripe publishable key and mode do not match.";
  return { configured: error === null, livemode, error, publishableKey };
}

/** Live donations remain closed until the launch checks are complete. */
export function donationsEnabled() {
  const config = billingConfiguration();
  return config.configured && Boolean(process.env.STRIPE_WEBHOOK_SECRET)
    && (config.livemode === false || process.env.STRIPE_DONATIONS_ENABLED === "true");
}

export function paymentMode(): { livemode: boolean; mode: "sandbox" | "live" } {
  const config = billingConfiguration();
  if (!config.configured || config.livemode === null) throw new Error(config.error ?? "Stripe is not configured.");
  return { livemode: config.livemode, mode: config.livemode ? "live" : "sandbox" };
}

export const stripeConfigured = billingConfiguration().configured;
const integrationSuffix = Array.from(randomBytes(8), (n) => String.fromCharCode(97 + n % 26)).join("");
const integrationIdentifier = process.env.STRIPE_INTEGRATION_IDENTIFIER ?? `fellowsheap-checkout-${integrationSuffix}`;
export function stripeIntegrationIdentifier(requestId?: string) {
  // A retry on another server instance must produce identical Stripe parameters.
  if (requestId && !process.env.STRIPE_INTEGRATION_IDENTIFIER) {
    const suffix = Array.from(createHash("sha256").update(requestId).digest().subarray(0, 8), (n) => String.fromCharCode(97 + n % 26)).join("");
    return `fellowsheap-checkout-${suffix}`;
  }
  return integrationIdentifier;
}
let client: Stripe | null = null;
export function stripe() {
  paymentMode();
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2026-11-18.endive", maxNetworkRetries: 2 });
  return client;
}

export function origin(req: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const site = new URL(configured ?? req.url);
  if (!configured && process.env.NODE_ENV === "production") throw new Error("Site URL is not configured.");
  if (site.protocol !== "https:" && !(site.protocol === "http:" && ["localhost", "127.0.0.1"].includes(site.hostname))) throw new Error("Site URL must use HTTPS.");
  return site.origin;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });

export interface PayoutInfo { account: string | null; enabled: boolean | null; status?: string; title?: string; student?: string }
