import "server-only";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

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

export const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
let client: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("Stripe is not configured");
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export function origin(req: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });

export interface PayoutInfo { account: string | null; enabled: boolean | null; status?: string; title?: string; student?: string }
