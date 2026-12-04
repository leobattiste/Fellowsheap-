"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { MapPin, Video, Phone, Users, ShieldCheck } from "@/components/hi";
import { useApp } from "@/lib/store";
import type { ActivityId, Booking, Fellow, MeetingType } from "@/lib/types";
import { activityName } from "@/lib/demo-data";
import { ACTIVITY_ICON } from "./icons";
import { Button, Chip, Group, Segmented, Sheet, money } from "./ui";

const MEETING: Record<MeetingType, { label: string; Icon: typeof Users }> = {
  in_person: { label: "In person", Icon: Users },
  video: { label: "Video call", Icon: Video },
  voice: { label: "Voice call", Icon: Phone },
};
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const fmtHour = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? " AM" : " PM"}`;

export function BookingSheet({ fellow: f, open, onClose }: { fellow: Fellow; open: boolean; onClose: () => void }) {
  const { requestBooking } = useApp();
  const first = f.displayName.split(" ")[0];
  const [meeting, setMeeting] = useState<MeetingType>(f.meeting[0]);
  const days = useMemo(() => {
    const out: Date[] = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) { const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(0, 0, 0, 0); out.push(d); }
    return out;
  }, []);
  const firstOpen = days.findIndex((d, i) => f.availability.includes(d.getDay()) && (i > 0 || new Date().getHours() + Math.ceil(f.noticeHours) < f.hours[1]));
  const [dayIdx, setDayIdx] = useState(Math.max(0, firstOpen));
  const [hour, setHour] = useState<number | null>(null);
  const [hours, setHours] = useState(Math.max(f.minHours, f.minHours > 1 ? f.minHours : 2));
  const [activity, setActivity] = useState<ActivityId>(f.activities[0]);
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const [done, setDone] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const rate = meeting === "in_person" ? f.rateInPerson : f.rateOnline;
  const day = days[dayIdx];
  const slots = useMemo(() => {
    const earliest = Date.now() + f.noticeHours * 36e5;
    const out: number[] = [];
    for (let h = f.hours[0]; h + hours <= f.hours[1]; h++) {
      const t = new Date(day); t.setHours(h);
      if (+t >= earliest) out.push(h);
    }
    return out;
  }, [day, f, hours]);
  const durations = [1, 2, 3, 4].filter((d) => d >= f.minHours);
  const canSubmit = hour !== null && slots.includes(hour) && note.trim().length > 3 && (meeting !== "in_person" || location.trim().length > 2);

  const submit = async () => {
    const at = new Date(day); at.setHours(hour!);
    setBusy(true);
    const b = await requestBooking({ fellowId: f.id, meeting, date: at.toISOString(), hours, activity, note: note.trim(), location: meeting === "in_person" ? location.trim() : undefined });
    setBusy(false);
    if (b) setDone(b);
  };
  const close = () => { onClose(); setTimeout(() => setDone(null), 400); };

  if (done) {
    const at = new Date(done.date);
    return (
      <Sheet open={open} onClose={close} detent="large">
        <div className="flex flex-col items-center px-8 pt-16 text-center">
          <svg viewBox="0 0 64 64" className="h-20 w-20" aria-hidden>
            <circle cx="32" cy="32" r="30" fill="#161616" />
            <path d="M19 33 l9 9 l17-19" fill="none" stroke="#FAFAFA" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
              style={{ strokeDasharray: 48, animation: "check-draw .5s .15s cubic-bezier(.32,.72,0,1) both" }} />
          </svg>
          <h2 className="mt-6 font-serif text-title1 font-semibold">Request sent to {first}</h2>
          <p className="mt-2 text-subhead text-charcoal-60">
            {DOW[at.getDay()]}, {at.toLocaleDateString(undefined, { month: "long", day: "numeric" })} at {fmtHour(at.getHours())} · {done.hours} hr · {money(done.total)}
          </p>
          <p className="mt-4 rounded-[20px] border border-line px-4 py-3 text-footnote text-charcoal-60">
            You&apos;re only charged if {first} accepts. You&apos;ll get a notification and a message in your thread.
          </p>
        </div>
        <div className="mt-10 grid gap-2.5 px-5">
          <Link href="/bookings" onClick={close}><Button className="w-full">View bookings</Button></Link>
          <Link href={`/messages/new?fellow=${f.id}`} onClick={close}><Button variant="tinted" className="w-full">Message {first}</Button></Link>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={close} title={`Book ${first}`}>
      <Group header="Meeting type">
        <div className="grid gap-2 p-2" style={{ gridTemplateColumns: `repeat(${f.meeting.length}, 1fr)` }}>
          {f.meeting.map((m) => {
            const { label, Icon } = MEETING[m];
            const on = m === meeting;
            return (
              <button key={m} onClick={() => setMeeting(m)} aria-pressed={on}
                className={clsx("pressable flex flex-col items-center gap-1 rounded-[20px] py-3 transition-colors", on ? "border border-forest bg-forest text-cream" : "border border-line")}>
                <Icon className="h-5 w-5" />
                <span className="text-footnote font-semibold">{label}</span>
                <span className={clsx("text-caption", on ? "text-cream/80" : "text-charcoal-60")}>${m === "in_person" ? f.rateInPerson : f.rateOnline}/hr</span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group header="Date">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto p-2">
          {days.map((d, i) => {
            const avail = f.availability.includes(d.getDay());
            const on = i === dayIdx;
            return (
              <button key={i} disabled={!avail} onClick={() => { setDayIdx(i); setHour(null); }} aria-pressed={on}
                aria-label={d.toDateString()}
                className={clsx("flex h-[46px] w-[52px] shrink-0 flex-col items-center justify-center rounded-full transition-colors",
                  on ? "border border-forest bg-forest text-cream" : avail ? "border border-line active:bg-charcoal/5" : "opacity-30")}>
                <span className="text-caption2 font-semibold uppercase">{i === 0 ? "Today" : DOW[d.getDay()]}</span>
                <span className="mt-0.5 text-title3 font-semibold tabular-nums">{d.getDate()}</span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group header="Duration">
        <div className="p-2">
          <Segmented value={String(hours)} onChange={(v) => { setHours(+v); }} options={durations.map((d) => ({ value: String(d), label: `${d} hr` }))} />
        </div>
      </Group>

      <Group header="Start time" footer={`${first} asks for ${f.noticeHours} hours' notice.`}>
        {slots.length ? (
          <div className="grid grid-cols-4 gap-1.5 p-2">
            {slots.map((h) => (
              <button key={h} onClick={() => setHour(h)} aria-pressed={hour === h}
                className={clsx("h-[46px] rounded-full text-subhead font-medium tabular-nums transition-colors", hour === h ? "border border-forest bg-forest text-cream" : "border border-line")}>
                {fmtHour(h)}
              </button>
            ))}
          </div>
        ) : <p className="p-4 text-subhead text-charcoal-60">No start times left on this day. Pick another date.</p>}
      </Group>

      <Group header="Activity">
        <div className="flex flex-wrap gap-2 p-3">
          {f.activities.map((a) => {
            const I = ACTIVITY_ICON[a];
            return <Chip key={a} active={activity === a} onClick={() => setActivity(a)} icon={<I className="h-[15px] w-[15px]" />}>{activityName(a)}</Chip>;
          })}
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
          placeholder={`What would you like to do with ${first}?`}
          className="block w-full resize-none border-t-[.5px] border-sep bg-transparent px-4 py-3 text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Describe the activity" />
      </Group>

      {meeting === "in_person" && (
        <Group header="Meeting place" footer="In-person sessions happen in public places, like a café, park, museum or venue.">
          <label className="flex items-center gap-2 px-4">
            <MapPin className="h-5 w-5 text-forest" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Lake Eola Park, by the swan boats"
              className="h-[46px] flex-1 bg-transparent text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Public meeting place" />
          </label>
        </Group>
      )}

      <Group header="Summary">
        <div className="space-y-1.5 px-4 py-3 text-body">
          <div className="flex justify-between"><span className="text-charcoal-60">{money(rate)} × {hours} {hours === 1 ? "hour" : "hours"}</span><span className="tabular-nums">{money(rate * hours)}</span></div>
          <div className="flex justify-between text-headline"><span>Session total</span><span className="tabular-nums">{money(rate * hours)}</span></div>
        </div>
      </Group>
      <p className="flex items-start gap-2 px-8 pt-3 text-footnote text-charcoal-60">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
        Payment is collected only when {first} accepts. Companionship on Fellowsheap is strictly platonic.
      </p>

      <div className="px-5 pt-4">
        <Button className="w-full" disabled={!canSubmit || busy} onClick={submit}>{busy ? "Sending…" : `Request booking · ${money(rate * hours)}`}</Button>
        {!canSubmit && <p className="mt-2 text-center text-footnote text-charcoal-60">
          {hour === null ? "Pick a start time" : note.trim().length <= 3 ? "Describe what you'd like to do" : "Add a public meeting place"}
        </p>}
      </div>
    </Sheet>
  );
}
