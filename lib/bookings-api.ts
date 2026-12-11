"use client";
import { errText, getSupabase } from "./supabase";
import type { DeliveryType, PricingType } from "./services";
import { PLATFORM_FEE_PCT } from "./services";
import type { Service } from "./services-api";

export type BookingStatus = "requested" | "accepted" | "declined" | "paid" | "completed" | "cancelled" | "disputed" | "refunded";
export const BOOKING_STATUS: Record<BookingStatus, string> = {
  requested: "Requested", accepted: "Accepted, waiting for payment", declined: "Declined", paid: "Paid and confirmed",
  completed: "Completed", cancelled: "Cancelled", disputed: "In dispute", refunded: "Refunded",
};
export interface Booking {
  id: string; serviceId: string; title: string; category: string; pricing: PricingType;
  clientId: string; studentId: string; startsAt: string; hours: number | null; delivery: DeliveryType; location: string | null; note: string;
  amountCents: number; feeCents: number; status: BookingStatus; createdAt: string; reviewed: boolean;
  peer: { id: string; name: string; username: string; avatarUrl: string | null } | null;
}
export interface BookingInput { startsAt: string; hours: number | null; delivery: DeliveryType; location: string; note: string }

type Row = Record<string, unknown>;
const toBooking = (r: Row): Booking => {
  const p = r.peer as Row | null;
  return {
    id: String(r.id), serviceId: String(r.service_id), title: String(r.title ?? ""), category: String(r.category ?? ""), pricing: (r.pricing as PricingType) ?? "hourly",
    clientId: String(r.client_id), studentId: String(r.student_id), startsAt: String(r.starts_at), hours: r.hours == null ? null : Number(r.hours),
    delivery: (r.delivery as DeliveryType) ?? "in_person", location: (r.location as string) ?? null, note: String(r.note ?? ""),
    amountCents: Number(r.amount_cents ?? 0), feeCents: Number(r.fee_cents ?? 0), status: (r.status as BookingStatus) ?? "requested",
    createdAt: String(r.created_at ?? ""), reviewed: Boolean(r.reviewed),
    peer: p ? { id: String(p.id), name: String(p.name ?? ""), username: String(p.username ?? ""), avatarUrl: (p.avatar_url as string) ?? null } : null,
  };
};

export const totalFor = (s: Pick<Service, "pricing" | "priceCents">, hours: number | null) =>
  s.pricing === "hourly" ? Math.round(s.priceCents * Math.max(hours ?? 1, 0.5)) : s.priceCents;

/* ---------- preview (demo) storage ---------- */
const KEY = "racs:bookings:v1";
type DemoBooking = Booking & { me: "client" | "student" };
const load = (): DemoBooking[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as DemoBooking[]; } catch { return []; } };
const store = (b: DemoBooking[]) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* ignore */ } };
const patch = (id: string, p: Partial<DemoBooking>) => store(load().map((b) => (b.id === id ? { ...b, ...p } : b)));

/* ---------- API ---------- */
export async function requestBooking(svc: Service, me: { id: string }, input: BookingInput): Promise<string> {
  const sb = getSupabase();
  if (!sb) {
    const amount = totalFor(svc, input.hours);
    const id = `b-${Date.now()}`;
    store([{ id, serviceId: svc.id, title: svc.title, category: svc.category, pricing: svc.pricing, clientId: me.id, studentId: svc.studentId,
      startsAt: input.startsAt, hours: svc.pricing === "hourly" ? input.hours : null, delivery: input.delivery, location: input.location || null, note: input.note,
      amountCents: amount, feeCents: Math.round(amount * PLATFORM_FEE_PCT / 100), status: "requested", createdAt: new Date().toISOString(), reviewed: false,
      peer: svc.student ? { id: svc.student.id, name: svc.student.name, username: svc.student.username, avatarUrl: svc.student.avatarUrl } : null, me: "client" }, ...load()]);
    // Preview: the student accepts a moment later so the whole flow can be tried.
    setTimeout(() => patch(id, { status: "accepted" }), 2500);
    return id;
  }
  const { data, error } = await sb.rpc("request_booking", { p_service: svc.id, p_starts: input.startsAt, p_hours: input.hours, p_delivery: input.delivery, p_location: input.location, p_note: input.note });
  if (error) throw new Error(errText(error));
  return String(data);
}

export async function myBookings(): Promise<Booking[]> {
  const sb = getSupabase();
  if (!sb) return load();
  const { data, error } = await sb.rpc("my_service_bookings");
  if (error) throw new Error(errText(error));
  return ((data as Row[]) ?? []).map(toBooking);
}

export async function respondBooking(id: string, action: "accept" | "decline" | "cancel"): Promise<void> {
  const sb = getSupabase();
  if (!sb) { patch(id, { status: action === "accept" ? "accepted" : action === "decline" ? "declined" : "cancelled" }); return; }
  const { error } = await sb.rpc("respond_booking", { p_booking: id, p_action: action });
  if (error) throw new Error(errText(error));
}

async function call(path: string, bookingId: string): Promise<Record<string, unknown>> {
  const sb = getSupabase()!;
  const { data } = await sb.auth.getSession();
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ bookingId }) });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(body.error ?? "Something went wrong. Try again."));
  return body;
}

/** Starts Stripe Checkout for an accepted booking. Returns the URL to open, or null in preview (marked paid). */
export async function payBooking(id: string): Promise<string | null> {
  if (!getSupabase()) { patch(id, { status: "paid" }); return null; }
  const body = await call("/api/bookings/pay", id);
  return String(body.url);
}

/** Client confirms the job is done: the student is paid out. */
export async function completeBooking(id: string): Promise<void> {
  if (!getSupabase()) { patch(id, { status: "completed" }); return; }
  await call("/api/bookings/complete", id);
}

/** Cancels a paid booking and refunds the client. */
export async function refundBooking(id: string): Promise<void> {
  if (!getSupabase()) { patch(id, { status: "refunded" }); return; }
  await call("/api/bookings/refund", id);
}

export async function leaveReview(id: string, rating: number, body: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) { patch(id, { reviewed: true }); return; }
  const { error } = await sb.rpc("leave_review", { p_booking: id, p_rating: rating, p_body: body });
  if (error) throw new Error(errText(error));
}
