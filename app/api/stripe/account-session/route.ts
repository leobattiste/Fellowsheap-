import { connectErrorResponse, connectResponse, connectService } from "@/lib/stripe-connect";

/** Short-lived, authenticated access to Stripe-managed payout and account tools. */
export async function POST(req: Request) {
  try { return connectResponse(await connectService.accountSession(req)); }
  catch (error) { return connectErrorResponse(error); }
}
