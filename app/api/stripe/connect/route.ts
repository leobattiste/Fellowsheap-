import { db, json, origin, SECRET, stripe, stripeConfigured, userFrom, type PayoutInfo } from "@/lib/server";

/** Starts or resumes Stripe Express onboarding for a verified student. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return json({ error: "Sign in first" }, 401);
  if (!stripeConfigured || !SECRET) return json({ error: "Payouts aren't set up on Fellowsheap yet. Your campaign can still be reviewed." }, 503);
  const sb = db();
  const { data: student } = await sb.rpc("is_student", { uid: user.id });
  if (!student) return json({ error: "Verify your student email first" }, 403);

  const { data: existing } = await sb.rpc("server_payout_account", { p_secret: SECRET, p_user: user.id });
  let account = (existing as PayoutInfo | null)?.account ?? null;
  if (!account) {
    const created = await stripe().accounts.create({
      type: "express",
      country: "US",
      email: user.email ?? undefined,
      business_type: "individual",
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_profile: { product_description: "Personal fundraising for college expenses on Fellowsheap", url: origin(req) },
      metadata: { frensheap_user: user.id },
    });
    account = created.id;
    await sb.rpc("server_set_payout_account", { p_secret: SECRET, p_user: user.id, p_account: account, p_enabled: false });
  }
  const link = await stripe().accountLinks.create({
    account,
    type: "account_onboarding",
    refresh_url: `${origin(req)}/fundraise?payouts=refresh`,
    return_url: `${origin(req)}/fundraise?payouts=done`,
  });
  return json({ url: link.url });
}

/** Refreshes whether the student's Stripe account can accept payments. */
export async function GET(req: Request) {
  const user = await userFrom(req);
  if (!user) return json({ error: "Sign in first" }, 401);
  if (!stripeConfigured || !SECRET) return json({ enabled: false });
  const sb = db();
  const { data } = await sb.rpc("server_payout_account", { p_secret: SECRET, p_user: user.id });
  const account = (data as PayoutInfo | null)?.account;
  if (!account) return json({ enabled: false });
  const acct = await stripe().accounts.retrieve(account);
  const enabled = Boolean(acct.charges_enabled);
  await sb.rpc("server_set_payout_account", { p_secret: SECRET, p_user: user.id, p_account: account, p_enabled: enabled });
  return json({ enabled });
}
