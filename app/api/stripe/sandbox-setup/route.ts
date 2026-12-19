import type Stripe from "stripe";
import { billingConfiguration, db, json, paymentMode, SECRET, stripe } from "@/lib/server";

/*
 * Sandbox previews only: registers this preview's Stripe event destinations (platform, connected accounts,
 * v2 thin) and stores their signing secrets server-side. Preview deployments sit behind Vercel Authentication,
 * so only signed-in team members can reach this route; Stripe gets through with the automation bypass secret,
 * which Vercel injects as VERCEL_AUTOMATION_BYPASS_SECRET. No secret is ever returned in the response.
 * Then each destination is pinged so delivery and signature checks can be confirmed.
 */
const API_VERSION = "2026-11-18.endive";
const DESTINATIONS: { name: string; payload: "snapshot" | "thin"; from: string[]; events: string[] }[] = [
  { name: "fittte platform", payload: "snapshot", from: ["@self"], events: [
    "identity.verification_session.verified", "identity.verification_session.requires_input", "identity.verification_session.canceled",
    "checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"] },
  { name: "fittte connected accounts", payload: "snapshot", from: ["@accounts"], events: [
    "checkout.session.completed", "checkout.session.async_payment_succeeded", "payment_intent.succeeded", "payment_intent.payment_failed",
    "charge.refunded", "charge.dispute.created", "payout.failed", "account.updated"] },
  { name: "fittte accounts v2", payload: "thin", from: ["@accounts"], events: [
    "v2.core.account.updated", "v2.core.account[requirements].updated",
    "v2.core.account[configuration.merchant].capability_status_updated", "v2.core.account[configuration.customer].capability_status_updated"] },
];

export async function GET() {
  if (process.env.VERCEL_ENV === "production") return json({ error: "Not available in production." }, 404);
  if (!billingConfiguration().configured) return json({ error: billingConfiguration().error ?? "Stripe is not configured." }, 503);
  if (paymentMode().livemode) return json({ error: "Sandbox keys only." }, 403);
  const host = process.env.VERCEL_BRANCH_URL;
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (!host) return json({ error: "This only runs on a Vercel preview." }, 400);
  if (!bypass) return json({ error: "Turn on \"Protection Bypass for Automation\" in Vercel (Settings > Deployment Protection) with the environment-variable option, then redeploy this preview." }, 409);

  const url = `https://${host}/api/stripe/webhook?x-vercel-protection-bypass=${encodeURIComponent(bypass)}`;
  const client = stripe();
  const { data: known, error } = await db().rpc("server_webhook_destinations", { p_secret: SECRET, p_host: host });
  if (error) return json({ error: "Couldn't read saved destinations." }, 500);
  const existing = new Map(((known ?? []) as { id: string; name: string }[]).map((d) => [d.name, d.id]));

  const results: { name: string; id: string; status: "created" | "existing"; ping: string }[] = [];
  for (const d of DESTINATIONS) {
    let id = existing.get(d.name);
    let status: "created" | "existing" = "existing";
    if (!id) {
      const created = await client.v2.core.eventDestinations.create({
        name: d.name, type: "webhook_endpoint", event_payload: d.payload, events_from: d.from, enabled_events: d.events,
        ...(d.payload === "snapshot" ? { snapshot_api_version: API_VERSION } : {}),
        webhook_endpoint: { url }, include: ["webhook_endpoint.signing_secret"],
        description: `Sandbox preview ${host}`,
      } as Stripe.V2.Core.EventDestinationCreateParams, { idempotencyKey: `fittte-dest-${host}-${d.name}` });
      const signing = created.webhook_endpoint?.signing_secret;
      if (!signing) return json({ error: `Stripe didn't return a signing secret for ${d.name}.` }, 502);
      const save = await db().rpc("server_save_webhook_secret", { p_secret: SECRET, p_destination: created.id, p_name: d.name, p_host: host, p_signing_secret: signing, p_livemode: false });
      if (save.error) return json({ error: "Couldn't save the signing secret." }, 500);
      id = created.id; status = "created";
    }
    let ping = "sent";
    try { await client.v2.core.eventDestinations.ping(id); } catch (e) { ping = `failed: ${(e as Error).message.slice(0, 120)}`; }
    results.push({ name: d.name, id, status, ping });
  }
  const events = await db().rpc("server_recent_events", { p_secret: SECRET });
  return json({ webhook: `https://${host}/api/stripe/webhook`, destinations: results, recentEvents: events.data ?? [] });
}
