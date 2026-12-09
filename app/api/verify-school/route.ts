import { db, json, SECRET, userFrom } from "@/lib/server";

/** Emails a 6-digit code to a .edu address. The database checks the address and rate-limits. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return json({ error: "Sign in first" }, 401);
  const { email } = (await req.json().catch(() => ({}))) as { email?: string };
  if (typeof email !== "string" || !email || email.length > 254) return json({ error: "Enter your school email" }, 400);

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from || !SECRET) return json({ error: "School email verification isn't set up yet. Please try again soon." }, 503);

  const { data: code, error } = await db().rpc("issue_school_code", { p_secret: SECRET, p_user: user.id, p_email: email });
  if (error) return json({ error: error.message }, 400);
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return json({ error: "We couldn’t create your code. Please try again." }, 503);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email.trim().toLowerCase()],
      template: { id: "fellowsheap-school-code", variables: { CODE: code } },
    }),
  });
  if (!res.ok) return json({ error: "We couldn't send the email. Check the address and try again." }, 502);
  return json({ ok: true });
}
