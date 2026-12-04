"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Sprout, CalendarClock, Wallet, Star, Eye, Check, X, Hourglass } from "lucide-react";
import { useApp } from "@/lib/store";
import { activityName } from "@/lib/demo-data";
import { NavBar, Group, Row, Switch, Button, Empty, Portrait, money } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Dashboard() {
  const { me, listing, bookings, setListingHidden, respondBooking, showToast, mode } = useApp();
  const [busy, setBusy] = useState<string | null>(null);

  const mine = useMemo(() => bookings.filter((b) => b.role === "fellow"), [bookings]);
  const requests = mine.filter((b) => b.status === "requested" && +new Date(b.date) > Date.now()).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const upcoming = mine.filter((b) => b.status === "confirmed" && +new Date(b.date) > Date.now()).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const completed = mine.filter((b) => b.status === "completed");

  const stats = useMemo(() => {
    const now = new Date();
    const series = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const total = completed.filter((b) => { const x = new Date(b.date); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth(); })
        .reduce((n, b) => n + b.total, 0);
      return { label: MONTHS[d.getMonth()], total };
    });
    return {
      month: series[5].total, series,
      hours: completed.reduce((n, b) => n + b.hours, 0),
    };
  }, [completed]);

  if (!me.isFellow || !listing) {
    return (
      <>
        <NavBar title="Fellow dashboard" back="/profile" large={false} />
        <Empty icon={<Sprout className="h-7 w-7" />} title="You're not listed yet" text="Create a free listing to start receiving booking requests."
          action={<Link href="/dashboard/listing"><Button>Become a Fellow</Button></Link>} />
      </>
    );
  }

  const max = Math.max(1, ...stats.series.map((s) => s.total));
  const inReview = mode === "live" && listing.approved === false;
  const respond = async (id: string, accept: boolean) => { setBusy(id); await respondBooking(id, accept); setBusy(null); };

  return (
    <>
      <NavBar title="Dashboard" back="/profile" />

      {inReview && (
        <div className="mx-4 mb-3 flex gap-3 rounded-[20px] border border-forest p-4">
          <Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-[#5A5A5A]" />
          <div>
            <div className="text-headline text-[#2B2B2B]">Your listing is in review</div>
            <p className="text-subhead text-[#2B2B2B]/80">We check every new Fellow before they appear in Discover. You&apos;ll be notified once it&apos;s live.</p>
          </div>
        </div>
      )}

      <div className="mx-4 flex items-center gap-3 rounded-[20px] border border-line p-3.5">
        <div className="h-12 w-12 overflow-hidden rounded-full"><Portrait fellow={listing} className="h-full w-full" initialsClass="text-[16px]" /></div>
        <div className="flex-1">
          <div className="text-headline">{me.fellowHidden ? "Away" : "Available"}</div>
          <div className="text-footnote text-charcoal-60">{me.fellowHidden ? "Hidden from Discover" : inReview ? "Visible once approved" : "Members can find and book you"}</div>
        </div>
        <Switch label="Available" checked={!me.fellowHidden} onChange={(v) => { setListingHidden(!v); showToast(v ? "You're available" : "You're away"); }} />
      </div>

      <section className="mx-4 mt-4 rounded-[20px] border border-line p-5 text-forest">
        <div className="text-subhead opacity-80">Earnings this month</div>
        <div className="mt-1 font-serif text-[44px] font-semibold leading-none tabular-nums">{money(stats.month)}</div>
        <div className="mt-5 flex h-24 items-end gap-2" aria-label="Completed-session earnings, last six months">
          {stats.series.map((s, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="w-full rounded-full bg-forest" style={{ height: `${Math.max(3, (s.total / max) * 72)}px`, opacity: i === 5 ? 1 : 0.35 }} title={money(s.total)} />
              <span className="text-caption2 opacity-70">{s.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-caption opacity-60">From completed sessions, before payment processing fees.</p>
      </section>

      <div className="mx-4 mt-3 grid grid-cols-3 gap-2">
        {[[completed.length, "Completed"], [stats.hours, "Hours"], [listing.reviewCount ? listing.rating.toFixed(1) : "–", "Rating"]].map(([v, l]) => (
          <div key={l} className="rounded-[20px] border border-line p-3">
            <div className="text-title2 font-semibold tabular-nums">{v}</div>
            <div className="text-caption text-charcoal-60">{l}</div>
          </div>
        ))}
      </div>

      <Group header={`Booking requests${requests.length ? ` (${requests.length})` : ""}`}>
        {requests.length ? requests.map((r) => {
          const at = new Date(r.date);
          return (
            <div key={r.id} className="border-b-[.5px] border-sep p-4 last:border-0">
              <div className="flex items-baseline justify-between">
                <span className="text-headline">{r.peer.name}</span>
                <span className="text-headline tabular-nums">{money(r.total)}</span>
              </div>
              <div className="text-subhead text-charcoal-60">
                {activityName(r.activity)} · {at.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}, {fmtHour(at.getHours())} · {r.hours} hr
              </div>
              {r.location && <div className="text-footnote text-charcoal-60">{r.location}</div>}
              {r.note && <p className="mt-1.5 text-subhead">{r.note}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="tinted" className="h-10 text-subhead" disabled={busy === r.id} onClick={() => respond(r.id, false)}><X className="h-4 w-4" /> Decline</Button>
                <Button className="h-10 text-subhead" disabled={busy === r.id} onClick={() => respond(r.id, true)}><Check className="h-4 w-4" /> Accept</Button>
              </div>
            </div>
          );
        }) : <Row label={<span className="text-charcoal-60">No pending requests</span>} />}
      </Group>

      {upcoming.length > 0 && (
        <Group header="Upcoming sessions">
          {upcoming.map((b) => {
            const at = new Date(b.date);
            return <Row key={b.id} label={b.peer.name} sub={`${activityName(b.activity)} · ${at.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}, ${fmtHour(at.getHours())}`} detail={money(b.total)} href="/bookings" />;
          })}
        </Group>
      )}

      <Group header="Manage">
        <Row icon={<Sprout className="h-[17px] w-[17px]" />} label="Edit listing" href="/dashboard/listing" />
        <Row icon={<Eye className="h-[17px] w-[17px]" />} iconBg="#555555" label="Preview my profile" href="/fellow/me" />
        <Row icon={<CalendarClock className="h-[17px] w-[17px]" />} iconBg="#6B6B6B" label="Availability" detail={`${listing.availability.length} days`} href="/dashboard/listing" />
        <Row icon={<Wallet className="h-[17px] w-[17px]" />} iconBg="#3A3A3A" label="Rates and payouts" detail={listing.meeting.includes("in_person") ? `$${listing.rateInPerson}/hr` : `$${listing.rateOnline}/hr`} href="/dashboard/listing" />
        <Row icon={<Star className="h-[17px] w-[17px]" />} iconBg="#A8A8A8" label="Reviews" detail={listing.reviewCount || "None yet"} />
      </Group>
    </>
  );
}
