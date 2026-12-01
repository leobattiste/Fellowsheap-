"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Camera, Users, Video, Phone } from "lucide-react";
import { useApp } from "@/lib/store";
import { ACTIVITIES } from "@/lib/demo-data";
import type { ActivityId, Fellow, MeetingType } from "@/lib/types";
import { ACTIVITY_ICON } from "@/components/icons";
import { NavBar, Group, Row, Chip, Button, Segmented, Portrait } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LANGS = ["English", "Spanish", "Portuguese", "French", "Haitian Creole", "Japanese", "Mandarin", "Korean", "German", "Italian", "Arabic", "Hindi"];

export default function ListingEditor() {
  const { me, listing, saveListing, showToast } = useApp();
  const router = useRouter();
  const [f, setF] = useState<Fellow>(() => listing ?? {
    id: "me", displayName: `${me.name.split(" ")[0]} ${me.name.split(" ")[1]?.[0] ?? ""}`.trim() + (me.name.includes(" ") ? "." : ""),
    age: 30, city: me.city.split(",")[0] ?? "Orlando", state: "FL", tone: 0, photoUrl: null,
    about: "", languages: ["English"], interests: [], activities: [], meeting: ["in_person"],
    rateInPerson: 25, rateOnline: 15, minHours: 1, noticeHours: 12, travelMiles: 10, boundaries: "",
    verified: me.verified, rating: 0, reviewCount: 0, joined: new Date().toISOString(),
    availability: [5, 6], hours: [10, 20], reviews: [],
  });
  const [interest, setInterest] = useState("");
  const set = (p: Partial<Fellow>) => setF({ ...f, ...p });
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const ready = f.about.trim().length >= 40 && f.activities.length > 0 && f.meeting.length > 0 && f.availability.length > 0;
  const isNew = !listing;

  const publish = () => {
    saveListing(f);
    showToast(isNew ? "Listing published" : "Listing updated");
    router.push("/dashboard");
  };

  return (
    <>
      <NavBar title={isNew ? "Become a Fellow" : "Edit listing"} back large={isNew}
        right={!isNew ? <button onClick={publish} disabled={!ready} className="text-headline disabled:opacity-30">Save</button> : undefined} />
      {isNew && <p className="px-4 pb-2 text-subhead text-charcoal-60">Listing yourself is free. Members find you by interests and activities, then request a time that suits you. You accept or decline every request.</p>}

      <div className="flex flex-col items-center pt-3">
        <div className="relative h-28 w-28 overflow-hidden rounded-full">
          <Portrait fellow={f} className="h-full w-full" initialsClass="text-[38px]" />
        </div>
        <button className="mt-2 inline-flex items-center gap-1.5 text-subhead font-semibold text-forest" onClick={() => showToast("Photo upload arrives with Supabase Storage")}>
          <Camera className="h-4 w-4" /> Add photos
        </button>
        <p className="text-caption text-charcoal-60">1 profile photo required, up to 6 more</p>
      </div>

      <Group header="About you" footer={`${f.about.trim().length}/40 characters minimum. Say what you enjoy and what a session with you is like.`}>
        <textarea value={f.about} onChange={(e) => set({ about: e.target.value })} rows={5} placeholder="I'm a lifelong Orlando local who loves…"
          className="block w-full resize-none bg-transparent px-4 py-3 text-body placeholder:text-charcoal/40 focus:outline-none" aria-label="About you" />
      </Group>

      <Group header="Activities you offer">
        <div className="flex flex-wrap gap-2 p-3">
          {ACTIVITIES.map((a) => {
            const I = ACTIVITY_ICON[a.id];
            return <Chip key={a.id} active={f.activities.includes(a.id)} onClick={() => set({ activities: toggle<ActivityId>(f.activities, a.id) })} icon={<I className="h-[15px] w-[15px]" />}>{a.name}</Chip>;
          })}
        </div>
      </Group>

      <Group header="Interests">
        <div className="flex flex-wrap gap-2 p-3">
          {f.interests.map((i) => <Chip key={i} active onClick={() => set({ interests: f.interests.filter((x) => x !== i) })}>{i} ✕</Chip>)}
          <form onSubmit={(e) => { e.preventDefault(); const v = interest.trim(); if (v && !f.interests.includes(v)) set({ interests: [...f.interests, v] }); setInterest(""); }}>
            <input value={interest} onChange={(e) => setInterest(e.target.value)} placeholder="Add interest"
              className="h-8 w-32 rounded-full bg-charcoal/[.05] px-3 text-subhead placeholder:text-charcoal/40 focus:outline-none" aria-label="Add interest" />
          </form>
        </div>
      </Group>

      <Group header="Languages">
        <div className="flex flex-wrap gap-2 p-3">
          {LANGS.map((l) => <Chip key={l} active={f.languages.includes(l)} onClick={() => set({ languages: toggle(f.languages, l) })}>{l}</Chip>)}
        </div>
      </Group>

      <Group header="Ways to meet and rates" footer="You keep your earnings, minus payment processing fees.">
        <div className="grid grid-cols-3 gap-2 p-2">
          {([["in_person", "In person", Users], ["video", "Video", Video], ["voice", "Voice", Phone]] as const).map(([m, l, I]) => {
            const on = f.meeting.includes(m);
            return (
              <button key={m} aria-pressed={on} onClick={() => set({ meeting: toggle<MeetingType>(f.meeting, m) })}
                className={clsx("flex flex-col items-center gap-1 rounded-[10px] py-3 text-footnote font-semibold", on ? "bg-forest text-cream" : "bg-charcoal/[.05]")}>
                <I className="h-5 w-5" />{l}
              </button>
            );
          })}
        </div>
        {f.meeting.includes("in_person") && <RateRow label="In-person rate" value={f.rateInPerson} onChange={(v) => set({ rateInPerson: v })} />}
        {f.meeting.some((m) => m !== "in_person") && <RateRow label="Online rate" value={f.rateOnline} onChange={(v) => set({ rateOnline: v })} />}
      </Group>

      <Group header="Weekly availability">
        <div className="grid grid-cols-7 gap-1 p-2">
          {DOW.map((d, i) => (
            <button key={d} aria-pressed={f.availability.includes(i)} onClick={() => set({ availability: toggle(f.availability, i).sort() })}
              className={clsx("h-11 rounded-[9px] text-footnote font-semibold", f.availability.includes(i) ? "bg-forest text-cream" : "bg-charcoal/[.05]")}>{d[0]}</button>
          ))}
        </div>
        <HourRow label="From" value={f.hours[0]} min={5} max={f.hours[1] - 1} onChange={(h) => set({ hours: [h, f.hours[1]] })} />
        <HourRow label="Until" value={f.hours[1]} min={f.hours[0] + 1} max={24} onChange={(h) => set({ hours: [f.hours[0], h] })} />
      </Group>

      <Group header="Booking rules">
        <div className="px-4 pb-1 pt-3 text-subhead text-charcoal-60">Minimum session</div>
        <div className="px-3 pb-3"><Segmented value={String(f.minHours)} onChange={(v) => set({ minHours: +v })} options={["1", "2", "3"].map((v) => ({ value: v, label: `${v} hr` }))} /></div>
        <div className="px-4 pb-1 text-subhead text-charcoal-60">Advance notice</div>
        <div className="px-3 pb-3"><Segmented value={String(f.noticeHours)} onChange={(v) => set({ noticeHours: +v })} options={["4", "12", "24", "48"].map((v) => ({ value: v, label: `${v} hr` }))} /></div>
        {f.meeting.includes("in_person") && <>
          <div className="px-4 pb-1 text-subhead text-charcoal-60">Travel radius</div>
          <div className="px-3 pb-3"><Segmented value={String(f.travelMiles)} onChange={(v) => set({ travelMiles: +v })} options={["5", "10", "25", "50"].map((v) => ({ value: v, label: `${v} mi` }))} /></div>
        </>}
      </Group>

      <Group header="Your boundaries" footer="Shown on your profile. Romantic and sexual services are never allowed.">
        <textarea value={f.boundaries} onChange={(e) => set({ boundaries: e.target.value })} rows={3} placeholder="e.g. Public places only. Daytime meetups for first sessions."
          className="block w-full resize-none bg-transparent px-4 py-3 text-body placeholder:text-charcoal/40 focus:outline-none" aria-label="Boundaries" />
      </Group>

      {isNew && (
        <div className="px-4 pb-6 pt-6">
          <Button className="w-full" disabled={!ready} onClick={publish}>Publish listing</Button>
          {!ready && <p className="mt-2 text-center text-footnote text-charcoal-60">Add an intro of 40+ characters, at least one activity, a way to meet and an available day.</p>}
        </div>
      )}
    </>
  );
}

function RateRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Row label={label} right={
      <span className="flex items-center gap-1 rounded-[9px] bg-charcoal/[.06] p-1">
        <button aria-label={`Lower ${label}`} className="h-7 w-8 text-title3" onClick={() => onChange(Math.max(10, value - 5))}>−</button>
        <span className="w-14 text-center text-headline tabular-nums">${value}</span>
        <button aria-label={`Raise ${label}`} className="h-7 w-8 text-title3" onClick={() => onChange(Math.min(200, value + 5))}>+</button>
      </span>} />
  );
}

function HourRow({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <Row label={label} right={
      <select value={value} onChange={(e) => onChange(+e.target.value)} className="rounded-[8px] bg-charcoal/[.06] px-2 py-1 text-body focus:outline-none" aria-label={label}>
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((h) => <option key={h} value={h}>{h === 24 ? "Midnight" : fmtHour(h)}</option>)}
      </select>} />
  );
}
