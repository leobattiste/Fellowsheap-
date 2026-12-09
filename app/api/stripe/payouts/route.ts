import { connectErrorResponse, connectResponse, connectService } from "@/lib/stripe-connect";

/** Stripe balances and payout history are scoped to the authenticated student's account. */
export async function GET(req: Request) {
  try { return connectResponse(await connectService.summary(req)); }
  catch (error) { return connectErrorResponse(error); }
}
