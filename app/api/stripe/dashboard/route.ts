import { connectErrorResponse, connectResponse, connectService } from "@/lib/stripe-connect";

/** Generate a new Stripe Dashboard link for each action; never cache or store login links. */
export async function POST(req: Request) {
  try { return connectResponse(await connectService.dashboard(req)); }
  catch (error) { return connectErrorResponse(error); }
}
