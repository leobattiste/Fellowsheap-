import "server-only";
import type Stripe from "stripe";
import { billingConfiguration, db, json, origin, paymentMode, SECRET, stripe, userFrom } from "@/lib/server";

/*
 * Booking payments use separate charges and transfers:
 * the client pays the platform when the student has accepted, the money is held on the platform,
 * and it is transferred to the student's connected account in full when the client marks the job complete.
 */
interface ServerBooking {
  id: string; client_id: string; student_id: string; status: string; amount_cents: number; fee_cents: number; title: string; series_id: string | null;
  payment_intent: string | null; transfer_id: string | null; student_account: string | null; student_enabled: boolean | null;
}

const fail = (error: string, status = 400) => json({ error }, status);

async function load(req: Request): Promise<{ user: { id: string }; b: ServerBooking } | Response> {
  if (!billingConfiguration().configured || !process.env.STRIPE_WEBHOOK_SECRET) return fail("Payments aren't open yet.", 503);
  const user = await userFrom(req);
  if (!user) return fail("Sign in again.", 401);
  const { bookingId } = (await req.json().catch(() => ({}))) as { bookingId?: string };
  if (!bookingId || !/^[0-9a-f-]{36}$/i.test(bookingId)) return fail("Booking not found.", 404);
  const { data, error } = await db().rpc("server_booking", { p_secret: SECRET, p_booking: bookingId });
  if (error || !data) return fail("Booking not found.", 404);
  return { user, b: data as ServerBooking };
}

const setStatus = (id: string, status: string, extra: { pi?: string; session?: string; transfer?: string; error?: string } = {}) =>
  db().rpc("server_set_booking", { p_secret: SECRET, p_booking: id, p_status: status, p_payment_intent: extra.pi ?? null, p_session: extra.session ?? null,
    p_transfer: extra.transfer ?? null, p_charge_error: extra.error ?? null });

export async function pay(req: Request) {
  const r = await load(req); if (r instanceof Response) return r;
  const { user, b } = r;
  if (b.client_id !== user.id) return fail("Only the client can pay for this booking.", 403);
  if (b.status !== "accepted") return fail(b.status === "paid" ? "This booking is already paid." : "The student has to accept before you pay.", 409);
  if (!b.student_account) return fail("This student hasn't set up payouts yet. Message them, then try again.", 409);
  const site = origin(req);
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: b.amount_cents, product_data: { name: b.title } } }],
    // Weekly series: save the card on this payment so the next sessions can be charged automatically.
    ...(b.series_id ? { customer_creation: "always" as const } : {}),
    payment_intent_data: { transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id, kind: "booking", series_id: b.series_id ?? "" },
      ...(b.series_id ? { setup_future_usage: "off_session" as const } : {}) },
    metadata: { booking_id: b.id, kind: "booking", series_id: b.series_id ?? "" },
    client_reference_id: user.id,
    success_url: `${site}/bookings?b=${b.id}&paid=1`,
    cancel_url: `${site}/bookings?b=${b.id}`,
  }, { idempotencyKey: `booking-pay-${b.id}-${b.amount_cents}` });
  return json({ url: session.url });
}

export async function complete(req: Request) {
  const r = await load(req); if (r instanceof Response) return r;
  const { user, b } = r;
  if (b.client_id !== user.id) return fail("Only the client can mark this booking complete.", 403);
  if (b.status !== "paid" || !b.payment_intent) return fail("Only paid bookings can be completed.", 409);
  if (!b.student_account) return fail("The student hasn't set up payouts yet.", 409);
  const pi = await stripe().paymentIntents.retrieve(b.payment_intent);
  const charge = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id;
  if (!charge) return fail("Payment not found.", 409);
  const transfer = b.transfer_id ? { id: b.transfer_id } : await stripe().transfers.create({
    amount: b.amount_cents - b.fee_cents, currency: "usd", destination: b.student_account,
    source_transaction: charge, transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id },
  }, { idempotencyKey: `booking-transfer-${b.id}` });
  const { error } = await setStatus(b.id, "completed", { transfer: transfer.id });
  if (error) return fail("Couldn't save. Try again.", 500);
  return json({ ok: true });
}

export async function refund(req: Request) {
  const r = await load(req); if (r instanceof Response) return r;
  const { user, b } = r;
  if (![b.client_id, b.student_id].includes(user.id)) return fail("You can't cancel this booking.", 403);
  if (b.status !== "paid" || !b.payment_intent) return fail("Only paid bookings can be refunded here.", 409);
  await stripe().refunds.create({ payment_intent: b.payment_intent, metadata: { booking_id: b.id } }, { idempotencyKey: `booking-refund-${b.id}` });
  const { error } = await setStatus(b.id, "refunded");
  if (error) return fail("Refund sent, but the booking didn't update. Refresh in a minute.", 500);
  return json({ ok: true });
}

/** Platform-account webhook events for bookings. Returns true when the event was a booking event. */
export async function handleBookingEvent(event: Stripe.Event): Promise<boolean> {
  if (event.account) return false;
  if (event.livemode !== paymentMode().livemode) return false;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.metadata?.kind !== "booking" || !s.metadata.booking_id) return false;
    if (s.payment_status !== "paid") return true;
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
    const { error } = await setStatus(s.metadata.booking_id, "paid", { pi, session: s.id });
    if (error) throw new Error("Couldn't record booking payment");
    if (s.metadata.series_id && pi) {
      const intent = await stripe().paymentIntents.retrieve(pi);
      const customer = typeof intent.customer === "string" ? intent.customer : intent.customer?.id;
      const pm = typeof intent.payment_method === "string" ? intent.payment_method : intent.payment_method?.id;
      if (customer && pm) {
        const { error: e } = await db().rpc("server_save_series_card", { p_secret: SECRET, p_series: s.metadata.series_id, p_customer: customer, p_payment_method: pm });
        if (e) throw new Error("Couldn't save the card for the series");
      }
    }
    return true;
  }
  if (event.type === "charge.dispute.created") {
    const d = event.data.object as Stripe.Dispute;
    const pi = typeof d.payment_intent === "string" ? d.payment_intent : d.payment_intent?.id;
    if (!pi) return false;
    const intent = await stripe().paymentIntents.retrieve(pi);
    if (intent.metadata?.kind !== "booking" || !intent.metadata.booking_id) return false;
    await setStatus(intent.metadata.booking_id, "disputed");
    return true;
  }
  return false;
}

/**
 * Daily job for weekly series: creates the coming week's sessions, then charges the saved card for
 * accepted sessions starting within two days. A failed charge leaves the session accepted so the client can pay by hand.
 */
export async function chargeDueSeries(): Promise<{ charged: number; failed: number }> {
  if (!billingConfiguration().configured) return { charged: 0, failed: 0 };
  const { data, error } = await db().rpc("server_series_due", { p_secret: SECRET });
  if (error) throw new Error("Couldn't load due sessions");
  let charged = 0, failed = 0;
  for (const d of (data ?? []) as { id: string; amount_cents: number; title: string; customer: string; payment_method: string }[]) {
    const { data: claimed } = await db().rpc("server_mark_charge_attempt", { p_secret: SECRET, p_booking: d.id });
    if (!claimed) continue;
    try {
      const pi = await stripe().paymentIntents.create({
        amount: d.amount_cents, currency: "usd", customer: d.customer, payment_method: d.payment_method, off_session: true, confirm: true,
        description: d.title, transfer_group: `booking_${d.id}`, metadata: { booking_id: d.id, kind: "booking" },
      }, { idempotencyKey: `series-charge-${d.id}` });
      if (pi.status === "succeeded") { await setStatus(d.id, "paid", { pi: pi.id }); charged++; }
      else { await setStatus(d.id, "accepted", { pi: pi.id, error: "Your card needs attention. Pay for this session to keep it." }); failed++; }
    } catch (e) {
      const msg = (e as { code?: string }).code === "authentication_required" ? "Your bank asked to confirm this payment. Pay for this session to keep it." : "Your saved card was declined. Pay for this session to keep it.";
      await setStatus(d.id, "accepted", { error: msg }); failed++;
    }
  }
  return { charged, failed };
}
