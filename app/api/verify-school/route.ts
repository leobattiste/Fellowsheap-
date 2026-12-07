import { db, json, SECRET, userFrom } from "@/lib/server";

/** Emails a 6-digit code to a .edu address. The database checks the address and rate-limits. */
export async function POST(req: Request) {
  const user = await userFrom(req);
  if (!user) return json({ error: "Sign in first" }, 401);
  const { email } = (await req.json().catch(() => ({}))) as { email?: string };
  if (!email || email.length > 254) return json({ error: "Enter your school email" }, 400);

  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!key || !from || !SECRET) return json({ error: "School email verification isn't set up yet. Please try again soon." }, 503);

  const { data: code, error } = await db().rpc("issue_school_code", { p_secret: SECRET, p_user: user.id, p_email: email });
  if (error) return json({ error: error.message }, 400);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email.trim().toLowerCase()],
      subject: `Your Fellowsheap code: ${code}`,
      text: `Your Fellowsheap student verification code is ${code}.\n\nIt expires in 15 minutes. If you didn't request this, you can ignore this email.`,
      html: `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#161616;max-width:480px">
        <p style="font-size:16px">Your Fellowsheap student verification code is</p>
        <p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:8px 0">${code}</p>
        <p style="font-size:14px;color:#6B6B6B">It expires in 15 minutes. If you didn't request this, you can ignore this email.</p>
      </div>`,
    }),
  });
  if (!res.ok) return json({ error: "We couldn't send the email. Check the address and try again." }, 502);
  return json({ ok: true });
}
