import { db, SECRET } from "./server";

export async function deliverBookingMail() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;

  const { data, error } = await db().rpc("booking_mail_batch", { p_secret: SECRET });
  if (error) throw error;
  if (!key || !from || !process.env.NEXT_PUBLIC_SITE_URL) throw new Error("Configure booking email delivery.");
  let sent = 0;
  for (const row of data ?? []) {
    const link = new URL("/bookings", process.env.NEXT_PUBLIC_SITE_URL);
    link.searchParams.set("b", row.booking);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": row.id },
      body: JSON.stringify({ from, to: row.email, subject: `fittte booking · ${row.kind}`, text: `Session: ${row.starts_at}\nUpdate: ${row.kind}\nView booking: ${link}` }),
    });
    if (!response.ok) throw new Error("Booking email delivery failed.");
    const saved = await db().rpc("booking_mail_sent", { p_secret: SECRET, p_id: row.id });
    if (saved.error) throw saved.error;
    sent++;
  }
  return sent;
}
