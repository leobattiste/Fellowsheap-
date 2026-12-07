import { db, json, origin, SECRET, stripe, stripeConfigured, userFrom, type PayoutInfo } from "@/lib/server";

interface Body { campaignId?: string; amountCents?: number; tipCents?: number; anonymous?: boolean; message?: string }

/**
 * Creates a Stripe Checkout session as a direct charge on the student's own Stripe account,
 * so the money goes straight to them. An optional tip is collected as Fellowsheap's application fee.
 */
export async function POST(req: Request) {
  // Without Stripe keys the app records clearly labelled test donations instead.
  if (!stripeConfigured || !SECRET) return json({ mode: "test" });

  const b = (await req.json().catch(() => ({}))) as Body;
  const amount = Math.round(Number(b.amountCents));
  const tip = Math.max(0, Math.round(Number(b.tipCents) || 0));
  if (!b.campaignId || !Number.isFinite(amount) || amount < 100 || amount > 1_000_000) return json({ error: "Enter between $1 and $10,000" }, 400);
  if (tip > amount) return json({ error: "Tip can't be more than the donation" }, 400);

  const user = await userFrom(req);
  const { data } = await db().rpc("server_campaign_payout", { p_secret: SECRET, p_campaign: b.campaignId });
  const info = data as PayoutInfo | null;
  if (!info || info.status !== "active") return json({ error: "This campaign isn't accepting donations" }, 409);
  if (!info.account || !info.enabled) return json({ error: "This student hasn't finished payout setup yet. Save the campaign and check back soon." }, 409);
  if (user && info.student === user.id) return json({ error: "You can't donate to your own campaign" }, 400);

  const back = `${origin(req)}/campaign/${b.campaignId}`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [
      { quantity: 1, price_data: { currency: "usd", unit_amount: amount, product_data: { name: `Donation: ${info.title}`.slice(0, 120) } } },
      ...(tip > 0 ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: tip, product_data: { name: "Tip to Fellowsheap" } } }] : []),
    ],
    payment_intent_data: tip > 0 ? { application_fee_amount: tip } : undefined,
    customer_email: user?.email ?? undefined,
    submit_type: "donate",
    metadata: {
      campaign: b.campaignId,
      donor: user?.id ?? "",
      amount: String(amount),
      tip: String(tip),
      anonymous: b.anonymous || !user ? "1" : "0",
      message: (b.message ?? "").trim().slice(0, 450),
    },
    success_url: `${back}?donated={CHECKOUT_SESSION_ID}`,
    cancel_url: back,
  }, { stripeAccount: info.account });
  return json({ url: session.url });
}
