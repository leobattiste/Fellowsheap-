"use client";
import { useState } from "react";
import Link from "next/link";
import { Sprout, CalendarClock, Wallet, Star, Eye, Check, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { activityName } from "@/lib/demo-data";
import { NavBar, Group, Row, Switch, Button, Empty, Portrait } from "@/components/ui";

// Sample figures until real bookings and payouts are flowing.
const SAMPLE = { month: 480, completed: 18, hours: 24, rating: 4.9, series: [120, 210, 180, 320, 410, 480], labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };

export default function Dashboard() {
  const { me, listing, updateMe, showToast } = useApp();
  const [requests, setRequests] = useState([
    { id: "q1", who: "Priya S.", activity: "conversation", when: "Sat, 2 PM · 2 hr", total: 50, note: "Coffee and a chat about moving to Orlando." },
    { id: "q2", who: "Marcus L.", activity: "events", when: "Fri, 7 PM · 3 hr", total: 75, note: "Company at the Dr. Phillips Center show." },
  ]);

  if (!me.isFellow || !listing) {
    return (
      <>
        <NavBar title="Fellow dashboard" back="/profile" large={false} />
        <Empty icon={<Sprout className="h-7 w-7" />} title="You're not listed yet" text="Create a free listing to start receiving booking requests."
          action={<Link href="/dashboard/listing"><Button>Become a Fellow</Button></Link>} />
      </>
    );
  }

  const max = Math.max(...SAMPLE.series);
  return (
    <>
      <NavBar title="Dashboard" back="/profile" />
      <div className="mx-4 flex items-center gap-3 rounded-[20px] bg-white p-3.5">
        <div className="h-12 w-12 overflow-hidden rounded-full"><Portrait fellow={listing} className="h-full w-full" initialsClass="text-[16px]" /></div>
        <div className="flex-1">
          <div className="text-headline">{me.fellowHidden ? "Away" : "Available"}</div>
          <div className="text-footnote text-charcoal-60">{me.fellowHidden ? "Hidden from Discover" : "Members can find and book you"}</div>
        </div>
        <Switch label="Available" checked={!me.fellowHidden} onChange={(v) => { updateMe({ fellowHidden: !v }); showToast(v ? "You're available" : "You're away"); }} />
      </div>

      <section className="mx-4 mt-4 rounded-[20px] bg-forest p-5 text-cream">
        <div className="text-subhead opacity-80">Earnings this month</div>
        <div className="mt-1 font-serif text-[44px] font-semibold leading-none tabular-nums">${SAMPLE.month}</div>
        <div className="mt-5 flex h-24 items-end gap-2" aria-label="Monthly earnings, last six months">
          {SAMPLE.series.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="w-full rounded-[6px] bg-cream/90" style={{ height: `${(v / max) * 72}px`, opacity: i === SAMPLE.series.length - 1 ? 1 : 0.35 }} title={`$${v}`} />
              <span className="text-caption2 opacity-70">{SAMPLE.labels[i]}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-caption opacity-60">Sample figures. Live numbers appear once payouts are connected.</p>
      </section>

      <div className="mx-4 mt-3 grid grid-cols-3 gap-2">
        {[[SAMPLE.completed, "Completed"], [SAMPLE.hours, "Hours booked"], [SAMPLE.rating.toFixed(1), "Rating"]].map(([v, l]) => (
          <div key={l} className="rounded-[16px] bg-white p-3">
            <div className="text-title2 font-semibold tabular-nums">{v}</div>
            <div className="text-caption text-charcoal-60">{l}</div>
          </div>
        ))}
      </div>

      <Group header={`Booking requests${requests.length ? ` (${requests.length})` : ""}`}>
        {requests.length ? requests.map((r) => (
          <div key={r.id} className="row-sep-wrap border-b-[.5px] border-sep p-4 last:border-0">
            <div className="flex items-baseline justify-between">
              <span className="text-headline">{r.who}</span>
              <span className="text-headline tabular-nums">${r.total}</span>
            </div>
            <div className="text-subhead text-charcoal-60">{activityName(r.activity)} · {r.when}</div>
            <p className="mt-1.5 text-subhead">{r.note}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="tinted" className="h-10 text-subhead" onClick={() => { setRequests(requests.filter((x) => x.id !== r.id)); showToast("Request declined"); }}><X className="h-4 w-4" /> Decline</Button>
              <Button className="h-10 text-subhead" onClick={() => { setRequests(requests.filter((x) => x.id !== r.id)); showToast("Booking accepted"); }}><Check className="h-4 w-4" /> Accept</Button>
            </div>
          </div>
        )) : <Row label={<span className="text-charcoal-60">No pending requests</span>} />}
      </Group>

      <Group header="Manage">
        <Row icon={<Sprout className="h-[17px] w-[17px]" />} label="Edit listing" href="/dashboard/listing" />
        <Row icon={<Eye className="h-[17px] w-[17px]" />} iconBg="#5C6F60" label="Preview my profile" href="/fellow/me" />
        <Row icon={<CalendarClock className="h-[17px] w-[17px]" />} iconBg="#B9805A" label="Availability" detail={`${listing.availability.length} days`} href="/dashboard/listing" />
        <Row icon={<Wallet className="h-[17px] w-[17px]" />} iconBg="#4F6B57" label="Rates and payouts" detail={`$${listing.rateInPerson}/hr`} href="/dashboard/listing" />
        <Row icon={<Star className="h-[17px] w-[17px]" />} iconBg="#D9A47D" label="Reviews" detail={listing.reviewCount || "None yet"} />
      </Group>
    </>
  );
}
