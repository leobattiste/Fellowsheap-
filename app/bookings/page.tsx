"use client";
import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { CalendarDays, MapPin, Video, Phone, Star, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/store";
import type { Booking } from "@/lib/types";
import { activityName } from "@/lib/demo-data";
import { NavBar, Segmented, Empty, Button, Avatar, Sheet, Group, Row, money } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";

const STATUS: Record<Booking["status"], { label: string; cls: string }> = {
  requested: { label: "Awaiting reply", cls: "bg-clay/25 text-[#8A5A38]" },
  confirmed: { label: "Confirmed", cls: "bg-forest/12 text-forest" },
  completed: { label: "Completed", cls: "bg-charcoal/[.07] text-charcoal/70" },
  declined: { label: "Declined", cls: "bg-charcoal/[.07] text-charcoal/70" },
  cancelled: { label: "Cancelled", cls: "bg-charcoal/[.07] text-charcoal/70" },
};

export default function Bookings() {
  const { bookings } = useApp();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [open, setOpen] = useState<string | null>(null);
  const now = Date.now();
  const upcoming = bookings.filter((b) => ["requested", "confirmed"].includes(b.status) && +new Date(b.date) > now).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const past = bookings.filter((b) => !upcoming.includes(b)).sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const list = tab === "upcoming" ? upcoming : past;
  const active = bookings.find((b) => b.id === open);

  return (
    <>
      <NavBar title="Bookings" />
      <div className="px-4 pt-1">
        <Segmented value={tab} onChange={setTab} options={[{ value: "upcoming", label: `Upcoming${upcoming.length ? ` (${upcoming.length})` : ""}` }, { value: "past", label: "Past" }]} />
      </div>
      {list.length ? (
        <div className="space-y-3 px-4 pt-4">
          {list.map((b) => <BookingCard key={b.id} b={b} onOpen={() => setOpen(b.id)} />)}
        </div>
      ) : (
        <Empty icon={<CalendarDays className="h-7 w-7" />} title={tab === "upcoming" ? "No upcoming sessions" : "No past sessions"}
          text={tab === "upcoming" ? "When you request a booking, it shows up here with its status." : "Completed and cancelled sessions show up here."}
          action={tab === "upcoming" ? <Link href="/discover"><Button variant="tinted" className="h-10 text-subhead">Find a Fellow</Button></Link> : undefined} />
      )}
      {active && <BookingDetail b={active} onClose={() => setOpen(null)} />}
    </>
  );
}

function BookingCard({ b, onOpen }: { b: Booking; onOpen: () => void }) {
  const { fellow } = useApp();
  const f = fellow(b.fellowId);
  if (!f) return null;
  const at = new Date(b.date);
  const s = STATUS[b.status];
  return (
    <button onClick={onOpen} className="pressable flex w-full gap-3 rounded-[18px] bg-white p-3.5 text-left">
      <div className="flex w-[54px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-forest text-cream">
        <span className="text-caption2 font-semibold uppercase">{at.toLocaleDateString(undefined, { month: "short" })}</span>
        <span className="text-title2 font-semibold leading-7 tabular-nums">{at.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-headline">{f.displayName}</span>
          <span className={clsx("shrink-0 rounded-full px-2 py-0.5 text-caption font-semibold", s.cls)}>{s.label}</span>
        </div>
        <div className="text-subhead text-charcoal-60">{activityName(b.activity)} · {fmtHour(at.getHours())} · {b.hours} hr</div>
        <div className="mt-1 flex items-center gap-1 truncate text-footnote text-charcoal-60">
          {b.meeting === "in_person" ? <MapPin className="h-3.5 w-3.5 shrink-0" /> : b.meeting === "video" ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
          <span className="truncate">{b.location ?? (b.meeting === "video" ? "Video call" : "Voice call")}</span>
        </div>
        {b.status === "completed" && !b.reviewed && <div className="mt-1.5 text-footnote font-semibold text-forest">Leave a review</div>}
      </div>
    </button>
  );
}

function BookingDetail({ b, onClose }: { b: Booking; onClose: () => void }) {
  const { fellow, cancelBooking, leaveReview, showToast } = useApp();
  const f = fellow(b.fellowId)!;
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const at = new Date(b.date);
  const first = f.displayName.split(" ")[0];
  const canCancel = b.status === "requested" || b.status === "confirmed";

  return (
    <Sheet open onClose={onClose} title="Booking">
      <div className="flex flex-col items-center px-6 pt-2 text-center">
        <Avatar fellow={f} size={72} />
        <h2 className="mt-3 text-title2 font-semibold">{activityName(b.activity)} with {first}</h2>
        <p className="text-subhead text-charcoal-60">{at.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
      </div>
      <Group className="mt-5">
        <Row label="Status" detail={STATUS[b.status].label} />
        <Row label="Time" detail={`${fmtHour(at.getHours())} – ${fmtHour(at.getHours() + b.hours)}`} />
        <Row label="Meeting" detail={b.meeting === "in_person" ? "In person" : b.meeting === "video" ? "Video call" : "Voice call"} />
        {b.location && <Row label="Place" detail={<span className="block max-w-[180px] truncate">{b.location}</span>} />}
        <Row label="Total" detail={`${money(b.total)} (${money(b.rate)}/hr)`} />
      </Group>
      {b.note && <Group header="Your plan"><p className="px-4 py-3 text-body">{b.note}</p></Group>}

      {b.meeting === "in_person" && canCancel && (
        <Group header="Safety" footer="Share your booking with someone you trust, and we'll check in after the session.">
          <Row icon={<ShieldCheck className="h-[17px] w-[17px]" />} label="Share with a trusted contact" chevron onClick={() => {
            const t = `I'm meeting ${f.displayName} via Fellowsheap at ${b.location} on ${at.toLocaleString()}.`;
            navigator.share ? navigator.share({ text: t }).catch(() => {}) : (navigator.clipboard?.writeText(t), showToast("Details copied"));
          }} />
        </Group>
      )}

      {b.status === "completed" && !b.reviewed && (
        <Group header={`How was your time with ${first}?`}>
          <div className="flex justify-center gap-2 pt-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-label={`${n} stars`} onClick={() => setRating(n)}>
                <Star className={clsx("h-9 w-9 transition-colors", n <= rating ? "fill-clay text-clay" : "text-charcoal/20")} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="What made it good? Keep it about the experience."
            className="mt-3 block w-full resize-none border-t-[.5px] border-sep bg-transparent px-4 py-3 text-body placeholder:text-charcoal/40 focus:outline-none" />
          <div className="p-3"><Button className="h-11 w-full" disabled={!rating} onClick={() => { leaveReview(b.id, rating, text); showToast("Review posted"); onClose(); }}>Post review</Button></div>
        </Group>
      )}

      <div className="grid gap-2 px-4 pt-5">
        <Link href={`/messages/new?fellow=${f.id}`}><Button variant="tinted" className="w-full">Message {first}</Button></Link>
        {canCancel && <Button variant="plain" className="text-[#C2453A]" onClick={() => { cancelBooking(b.id); showToast("Booking cancelled"); onClose(); }}>Cancel booking</Button>}
      </div>
    </Sheet>
  );
}
