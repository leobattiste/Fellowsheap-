import { billingConfiguration, donationsEnabled, json } from "@/lib/server";

/** Public status only. No server keys, account IDs or configuration details. */
export async function GET() {
  const { livemode } = billingConfiguration();
  const donationsConfigured = donationsEnabled();
  const response = json({ configured: donationsConfigured, livemode: donationsConfigured ? livemode : null }, 200);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
