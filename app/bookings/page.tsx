"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { Button, Portrait, Sheet } from "@/components/ui";
import { Tabs } from "@/components/tabs";
import { DELIVERY } from "@/lib/services";
import { BOOKING_STATUS, completeBooking, leaveReview, myBookings, payBooking, refundBooking, respondBooking, type Booking } from "@/lib/bookings-api";

const usd = (c: number) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const UPCOMING = new Set(["requested", "accepted", "paid", "disputed"]);

export default function Page() { return <Suspense><Bookings /></Suspense>; }

function Bookings() {
  const { me, signedIn, showToast } = useApp();
  const params = useSearchParams();
  const [list, setList] = useState<Booking[] | null>(null);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [review, setReview] = useState<Booking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => myBookings().then(setList).catch((e) => { showToast((e as Error).message); setList([]); }), [showToast]);
  useEffect(() => { if (signedIn) load(); }, [signedIn, load]);
  useEffect(() => { if (params.get("paid")) showToast("Payment received. You're booked."); }, [params, showToast]);
  // Preview mode accepts requests after a moment; refresh so it shows.
  useEffect(() => { const t = setInterval(() => { if (list?.some((b) => b.status === "requested")) load(); }, 3000); return () => clearInterval(t); }, [list, load]);

  if (!signedIn) return <div className="px-4"><h1 className="text-largetitle font-bold">Bookings</h1><p className="mt-2 text-body text-charcoal-60"><Link href="/sign-in" className="underline underline-offset-4">Sign in</Link> to see your bookings.</p></div>;

  const act = async (b: Booking, fn: () => Promise<unknown>, done: string) => {
    setBusy(b.id);
    try { await fn(); showToast(done); await load(); } catch (e) { showToast((e as Error).message); } finally { setBusy(null); }
  };
  const pay = async (b: Booking) => {
    setBusy(b.id);
    try { const url = await payBooking(b.id); if (url) { window.location.href = url; return; } showToast("Paid. You're booked."); await load(); }
    catch (e) { showToast((e as Error).message); } finally { setBusy(null); }
  };

  const shown = (list ?? []).filter((b) => (tab === "upcoming") === UPCOMING.has(b.status));

  return (
    <div className="min-w-0 pb-10">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Bookings</h1></div>
      <div className="mx-4 mt-2"><Tabs id="bookings" label="Bookings" value={tab} onChange={setTab} options={[{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }]} /></div>

      {list === null ? (
        <div className="mt-4 space-y-2.5 px-4">{[0, 1].map((i) => <div key={i} className="h-[150px] animate-pulse rounded-[20px] bg-cream-200" />)}</div>
      ) : shown.length === 0 ? (
        <div className="mt-6 px-4">
          <h2 className="text-title3 font-semibold">{tab === "upcoming" ? "No upcoming bookings" : "No past bookings"}</h2>
          <p className="mt-1 max-w-[520px] text-body text-charcoal-60">{tab === "upcoming" ? "Find a student for what you need, or add services so clients can book you." : "Completed and cancelled bookings show up here."}</p>
          {tab === "upcoming" && <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/explore" className="inline-flex h-[46px] items-center rounded-full bg-forest px-5 text-body text-cream">Explore services</Link>
            {me.student && <Link href="/profile/services" className="inline-flex h-[46px] items-center rounded-full border border-line px-5 text-body">Your services</Link>}
          </div>}
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5 px-4">
          {shown.map((b) => {
            const client = b.clientId === me.id;
            const btn = "pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body disabled:opacity-60";
            return (
              <li key={b.id} className={clsx("rounded-[20px] border p-4", params.get("b") === b.id ? "border-forest" : "border-line")}>
                <div className="flex items-start gap-3">
                  {b.peer && <Link href={`/u/${b.peer.username}`} className="h-11 w-11 shrink-0 overflow-hidden rounded-full"><Portrait person={{ id: b.peer.id, name: b.peer.name, avatarUrl: b.peer.avatarUrl }} className="h-full w-full" /></Link>}
                  <div className="min-w-0 flex-1">
                    <p className="text-subhead text-charcoal-60">{client ? "You booked" : "Booked by"} {b.peer?.name}</p>
                    <Link href={`/service/${b.serviceId}`} className="block text-headline font-semibold hover:underline">{b.title}</Link>
                    <p className="mt-1 text-body">{when(b.startsAt)}{b.hours ? ` · ${b.hours} hr` : ""} · {DELIVERY.find(([v]) => v === b.delivery)?.[1]}</p>
                    {b.location && <p className="text-body text-charcoal-60">{b.location}</p>}
                    {b.note && <p className="mt-1 text-body text-charcoal-60">“{b.note}”</p>}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-subhead text-charcoal-60">{BOOKING_STATUS[b.status]}</span>
                  <span className="text-headline font-semibold">{usd(client ? b.amountCents : b.amountCents - b.feeCents)}{!client && <span className="text-subhead font-normal text-charcoal-60"> you earn</span>}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!client && b.status === "requested" && <>
                    <button disabled={busy === b.id} className={clsx(btn, "border-forest bg-forest text-cream")} onClick={() => act(b, () => respondBooking(b.id, "accept"), "Accepted")}>Accept</button>
                    <button disabled={busy === b.id} className={clsx(btn, "border-line")} onClick={() => act(b, () => respondBooking(b.id, "decline"), "Declined")}>Decline</button>
                  </>}
                  {client && b.status === "accepted" && <button disabled={busy === b.id} className={clsx(btn, "border-forest bg-forest text-cream")} onClick={() => pay(b)}>Pay {usd(b.amountCents)}</button>}
                  {client && b.status === "paid" && <button disabled={busy === b.id} className={clsx(btn, "border-forest bg-forest text-cream")} onClick={() => act(b, () => completeBooking(b.id), "Marked complete. The student is paid.")}>Mark complete</button>}
                  {client && b.status === "completed" && !b.reviewed && <button className={clsx(btn, "border-forest bg-forest text-cream")} onClick={() => setReview(b)}>Leave a review</button>}
                  {(b.status === "requested" || b.status === "accepted") && <button disabled={busy === b.id} className={clsx(btn, "border-line")} onClick={() => act(b, () => respondBooking(b.id, "cancel"), "Cancelled")}>Cancel</button>}
                  {b.status === "paid" && <button disabled={busy === b.id} className={clsx(btn, "border-line")} onClick={() => act(b, () => refundBooking(b.id), "Cancelled and refunded")}>Cancel and refund</button>}
                  {b.peer && <Link href={`/u/${b.peer.username}`} className={clsx(btn, "border-line")}>Profile</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ReviewSheet b={review} onClose={() => setReview(null)} onDone={load} />
    </div>
  );
}

function ReviewSheet({ b, onClose, onDone }: { b: Booking | null; onClose: () => void; onDone: () => void }) {
  const { showToast } = useApp();
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setRating(5); setBody(""); }, [b?.id]);
  return (
    <Sheet open={!!b} onClose={onClose} title="Leave a review" detent="auto">
      {b && <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
        <p className="text-body text-charcoal-60">{b.title} with {b.peer?.name}</p>
        <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)}
            className={clsx("grid h-11 w-11 place-items-center text-[28px]", n <= rating ? "text-forest" : "text-line")}>★</button>)}
        </div>
        <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 1000))} rows={3} placeholder="How did it go?" aria-label="Review"
          className="mt-3 w-full resize-none rounded-[20px] border border-line p-4 text-body focus:outline-none" />
        <Button className="mt-3 w-full" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await leaveReview(b.id, rating, body.trim()); showToast("Thanks for your review"); onClose(); onDone(); }
          catch (e) { showToast((e as Error).message); } finally { setBusy(false); }
        }}>Post review</Button>
      </div>}
    </Sheet>
  );
}
