"use client";
import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { CalendarDays, MapPin, Video, Phone, Star, ShieldCheck } from "@/components/hi";
import { useApp } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { activityName } from "@/lib/demo-data";
import { NavBar, Segmented, Empty, Button, Avatar, Sheet, Group, Row, money } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";

const STATUS: Record<Booking["status"], { label: string; cls: string }> = {
  requested: { label: "Awaiting reply", cls: "border border-forest text-forest" },
  confirmed: { label: "Confirmed", cls: "border border-forest bg-forest text-cream" },
  completed: { label: "Completed", cls: "border border-line text-charcoal/70" },
  declined: { label: "Declined", cls: "border border-line text-charcoal/60 line-through" },
  cancelled: { label: "Cancelled", cls: "border border-line text-charcoal/60 line-through" },
};
const ended = (b: Booking) => +new Date(b.date) + b.hours * 36e5 <= Date.now();
const avatarOf = (b: Booking) => ({ displayName: b.peer.name, photoUrl: b.peer.photoUrl, tone: b.peer.tone });

export default function Bookings() {
  const { bookings, signedIn, loading } = useApp();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [open, setOpen] = useState<string | null>(null);
  const now = Date.now();
  const upcoming = bookings.filter((b) => ["requested", "confirmed"].includes(b.status) && +new Date(b.date) + b.hours * 36e5 > now).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const past = bookings.filter((b) => !upcoming.includes(b)).sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const list = tab === "upcoming" ? upcoming : past;
  const active = bookings.find((b) => b.id === open);

  return (
    <>
      <NavBar title="Bookings" />
      <div className="px-4 pt-1">
        <Segmented value={tab} onChange={setTab} options={[{ value: "upcoming", label: `Upcoming${upcoming.length ? ` (${upcoming.length})` : ""}` }, { value: "past", label: "Past" }]} />
      </div>
      {!signedIn ? (
        <Empty icon={<CalendarDays className="h-7 w-7" />} title="Sign in to see bookings" text="Requests, confirmed sessions and past bookings show up here."
          action={<Link href="/sign-in"><Button variant="tinted" className="text-subhead">Sign in</Button></Link>} />
      ) : list.length ? (
        <div className="space-y-3 px-4 pt-4">
          {list.map((b) => <BookingCard key={b.id} b={b} onOpen={() => setOpen(b.id)} />)}
        </div>
      ) : loading ? null : (
        <Empty icon={<CalendarDays className="h-7 w-7" />} title={tab === "upcoming" ? "No upcoming sessions" : "No past sessions"}
          text={tab === "upcoming" ? "When you request a booking, it shows up here with its status." : "Completed and cancelled sessions show up here."}
          action={tab === "upcoming" ? <Link href="/discover"><Button variant="tinted" className="text-subhead">Find a Fellow</Button></Link> : undefined} />
      )}
      {active && <BookingDetail b={active} onClose={() => setOpen(null)} />}
    </>
  );
}

function BookingCard({ b, onOpen }: { b: Booking; onOpen: () => void }) {
  const at = new Date(b.date);
  const s = STATUS[b.status];
  return (
    <button onClick={onOpen} className="pressable flex w-full gap-3 rounded-[20px] border border-line p-3.5 text-left">
      <div className="flex w-[54px] shrink-0 flex-col items-center justify-center rounded-[20px] bg-forest text-cream">
        <span className="text-caption2 font-semibold uppercase">{at.toLocaleDateString(undefined, { month: "short" })}</span>
        <span className="text-title2 font-semibold leading-7 tabular-nums">{at.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-headline">{b.peer.name}</span>
          <span className={clsx("inline-flex h-[46px] shrink-0 items-center rounded-full px-4 text-footnote font-semibold", s.cls)}>{b.role === "fellow" && b.status === "requested" ? "Needs your reply" : s.label}</span>
        </div>
        <div className="text-subhead text-charcoal-60">{activityName(b.activity)} · {fmtHour(at.getHours())} · {b.hours} hr{b.role === "fellow" ? " · You're the Fellow" : ""}</div>
        <div className="mt-1 flex items-center gap-1 truncate text-footnote text-charcoal-60">
          {b.meeting === "in_person" ? <MapPin className="h-3.5 w-3.5 shrink-0" /> : b.meeting === "video" ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          <span className="truncate">{b.location ?? (b.meeting === "video" ? "Video call" : "Voice call")}</span>
        </div>
        {b.status === "completed" && !b.reviewed && <div className="mt-1.5 text-footnote font-semibold text-forest">Leave a review</div>}
        {b.status === "confirmed" && ended(b) && <div className="mt-1.5 text-footnote font-semibold text-forest">Mark as completed</div>}
      </div>
    </button>
  );
}

function BookingDetail({ b, onClose }: { b: Booking; onClose: () => void }) {
  const { cancelBooking, respondBooking, completeBooking, leaveReview, showToast, conversations } = useApp();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const at = new Date(b.date);
  const first = b.peer.name.split(" ")[0];
  const canCancel = (b.status === "requested" || b.status === "confirmed") && at.getTime() > Date.now();
  const conv = conversations.find((c) => c.peer.id === b.peer.id);
  const msgHref = conv ? `/messages/${conv.id}` : `/messages/new?fellow=${b.peer.id}`;
  const run = async (fn: () => Promise<void>, close = true) => { setBusy(true); await fn(); setBusy(false); if (close) onClose(); };

  return (
    <Sheet open onClose={onClose} title="Booking">
      <div className="flex flex-col items-center px-6 pt-2 text-center">
        <Avatar fellow={avatarOf(b)} size={72} />
        <h2 className="mt-3 text-title2 font-semibold">{activityName(b.activity)} with {first}</h2>
        <p className="text-subhead text-charcoal-60">{at.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
      </div>
      <Group className="mt-5">
        <Row label="Status" detail={STATUS[b.status].label} />
        <Row label="Time" detail={`${fmtHour(at.getHours())} – ${fmtHour((at.getHours() + b.hours) % 24)}`} />
        <Row label="Meeting" detail={b.meeting === "in_person" ? "In person" : b.meeting === "video" ? "Video call" : "Voice call"} />
        {b.location && <Row label="Place" detail={<span className="block max-w-[180px] truncate">{b.location}</span>} />}
        <Row label={b.role === "fellow" ? "You earn" : "Total"} detail={`${money(b.total)} (${money(b.rate)}/hr)`} />
      </Group>
      {b.note && <Group header={b.role === "fellow" ? `${first}'s plan` : "Your plan"}><p className="px-4 py-3 text-body">{b.note}</p></Group>}

      {b.role === "fellow" && b.status === "requested" && (
        <div className="grid grid-cols-2 gap-2 px-4 pt-5">
          <Button variant="tinted" disabled={busy} onClick={() => run(() => respondBooking(b.id, false))}>Decline</Button>
          <Button disabled={busy} onClick={() => run(() => respondBooking(b.id, true))}>Accept</Button>
        </div>
      )}

      {b.meeting === "in_person" && canCancel && (
        <Group header="Safety" footer="Share your booking with someone you trust before you meet.">
          <Row icon={<ShieldCheck className="h-5 w-5" />} label="Share with a trusted contact" chevron onClick={() => {
            const t = `I'm meeting ${b.peer.name} via Fellowsheap at ${b.location} on ${at.toLocaleString()}.`;
            navigator.share ? navigator.share({ text: t }).catch(() => {}) : (navigator.clipboard?.writeText(t), showToast("Details copied"));
          }} />
        </Group>
      )}

      {b.status === "confirmed" && ended(b) && (
        <div className="px-4 pt-5">
          <Button className="w-full" disabled={busy} onClick={() => run(() => completeBooking(b.id), false)}>Mark session as completed</Button>
        </div>
      )}

      {b.status === "completed" && !b.reviewed && (
        <Group header={`How was your time with ${first}?`}>
          <div className="flex justify-center gap-2 pt-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
                <Star className={clsx("h-9 w-9 transition-colors", n <= rating ? "fill-forest text-forest" : "text-charcoal/20")} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="What made it good? Keep it about the experience."
            className="mt-3 block w-full resize-none border-t-[.5px] border-sep bg-transparent px-4 py-3 text-body placeholder:text-charcoal/60 focus:outline-none" />
          <div className="p-3"><Button className="w-full" disabled={!rating || busy} onClick={() => run(() => leaveReview(b.id, rating, text))}>Post review</Button></div>
        </Group>
      )}

      <div className="grid gap-2 px-4 pt-5">
        <Link href={msgHref}><Button variant="tinted" className="w-full">Message {first}</Button></Link>
        {canCancel && <Button variant="plain" disabled={busy} className="text-[#2B2B2B]" onClick={() => run(() => cancelBooking(b.id))}>Cancel booking</Button>}
      </div>
    </Sheet>
  );
}
