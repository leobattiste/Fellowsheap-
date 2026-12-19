import { connectErrorResponse, connectResponse, connectService } from "@/lib/stripe-connect";

/** Create the approved partner's connected account (onboarding runs in the embedded component). */
export async function POST(req: Request) {
  try { return connectResponse(await connectService.onboarding(req)); }
  catch (error) { return connectErrorResponse(error); }
}

/** Card-payment capability and bank-payout readiness are intentionally separate. */
export async function GET(req: Request) {
  try { return connectResponse(await connectService.refresh(req)); }
  catch (error) { return connectErrorResponse(error); }
}
