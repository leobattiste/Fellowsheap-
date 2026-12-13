import { chargeDueSeries } from "@/lib/booking-payments";
import { json } from "@/lib/server";

/** Vercel Cron, daily. Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "Not allowed" }, 401);
  return json(await chargeDueSeries());
}
