import {deliverBookingMail} from "@/lib/booking-mail";
import {reconcileSettlements} from "@/lib/booking-payments";
import {json} from "@/lib/server";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return json({error:"Not allowed"},401);
  const results = await Promise.allSettled([reconcileSettlements(), deliverBookingMail()]);
  return results.some(r=>r.status==="rejected") ? json({error:"Booking updates require retry"},503) : json({ok:true});
}
