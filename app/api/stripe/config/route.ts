import { billingConfiguration, json } from "@/lib/server";

/** Public status only. No server keys, account IDs or configuration details. */
export async function GET() {
  const { configured, livemode } = billingConfiguration();
  const donationsConfigured = configured && Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  const response = json({ configured: donationsConfigured, livemode: donationsConfigured ? livemode : null }, 200);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
