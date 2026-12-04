"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Camera, Users, Video, Phone, Plus, X, Loader2 } from "@/components/hi";
import { useApp } from "@/lib/store";
import { ACTIVITIES } from "@/lib/demo-data";
import type { ActivityId, Fellow, MeetingType } from "@/lib/types";
import { ACTIVITY_ICON } from "@/components/icons";
import { NavBar, Group, Row, Chip, Button, Segmented, Portrait } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LANGS = ["English", "Spanish", "Portuguese", "French", "Haitian Creole", "Japanese", "Mandarin", "Korean", "German", "Italian", "Arabic", "Hindi"];

export default function ListingEditor() {
  const { me, listing, saveListing, showToast, uploadPhoto, requireAccount, mode, signedIn } = useApp();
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
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<null | "main" | "gallery">(null);
  const mainInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (mode === "live" && !signedIn) requireAccount(); }, [mode, signedIn, requireAccount]);
  useEffect(() => { if (listing) setF(listing); }, [listing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (p: Partial<Fellow>) => setF({ ...f, ...p });
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const gallery = f.gallery ?? [];
  const ready = Boolean(f.photoUrl) && f.about.trim().length >= 40 && f.activities.length > 0 && f.meeting.length > 0 && f.availability.length > 0;

  const onPick = async (kind: "main" | "gallery", files: FileList | null) => {
    if (!files?.length) return;
    setUploading(kind);
    if (kind === "main") {
      const url = await uploadPhoto(files[0]);
      if (url) setF((x) => ({ ...x, photoUrl: url }));
    } else {
      const room = 6 - gallery.length;
      const urls: string[] = [];
      for (const file of Array.from(files).slice(0, room)) { const u = await uploadPhoto(file); if (u) urls.push(u); }
      if (files.length > room) showToast("Up to 6 gallery photos");
      setF((x) => ({ ...x, gallery: [...(x.gallery ?? []), ...urls] }));
    }
    setUploading(null);
  };
  const isNew = !listing;

  const publish = async () => {
    setSaving(true);
    const ok = await saveListing(f);
    setSaving(false);
    if (!ok) return;
    showToast(isNew ? (mode === "live" ? "Listing submitted for review" : "Listing published") : "Listing updated");
    router.push("/dashboard");
  };

  return (
    <>
      <NavBar title={isNew ? "Become a Fellow" : "Edit listing"} back large={isNew}
        right={!isNew ? <button onClick={publish} disabled={!ready || saving} className="text-headline disabled:opacity-30">{saving ? "Saving…" : "Save"}</button> : undefined} />
      {isNew && <p className="px-4 pb-2 text-subhead text-charcoal-60">Listing yourself is free. Members find you by interests and activities, then request a time that suits you. You accept or decline every request.</p>}

      <input ref={mainInput} type="file" accept="image/*" hidden onChange={(e) => { onPick("main", e.target.files); e.target.value = ""; }} />
      <input ref={galleryInput} type="file" accept="image/*" multiple hidden onChange={(e) => { onPick("gallery", e.target.files); e.target.value = ""; }} />
      <div className="flex flex-col items-center pt-3">
        <button onClick={() => mainInput.current?.click()} className="pressable relative h-28 w-28 overflow-hidden rounded-full" aria-label={f.photoUrl ? "Change profile photo" : "Add profile photo"}>
          <Portrait fellow={f} className="h-full w-full" initialsClass="text-[38px]" />
          <span className="material-dark absolute inset-x-0 bottom-0 grid h-8 place-items-center text-white">
            {uploading === "main" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </span>
        </button>
        <button className="mt-2 text-subhead font-semibold text-forest" onClick={() => mainInput.current?.click()}>
          {f.photoUrl ? "Change profile photo" : "Add profile photo"}
        </button>
        <p className="text-caption text-charcoal-60">{f.photoUrl ? "A clear, recent photo of your face works best" : "Required. A clear, recent photo of your face"}</p>
      </div>

      <Group header={`Gallery (${gallery.length}/6)`} footer="Photos of you doing the things you offer help Members choose.">
        <div className="grid grid-cols-3 gap-2 p-2">
          {gallery.map((url, i) => (
            <div key={url} className="relative aspect-square overflow-hidden rounded-[20px] border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Gallery photo ${i + 1}`} className="h-full w-full object-cover" />
              <button aria-label={`Remove photo ${i + 1}`} onClick={() => set({ gallery: gallery.filter((x) => x !== url) })}
                className="material-dark absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full text-white"><X className="h-3.5 w-3.5" strokeWidth={2.6} /></button>
            </div>
          ))}
          {gallery.length < 6 && (
            <button onClick={() => galleryInput.current?.click()} disabled={uploading !== null}
              className="grid aspect-square place-items-center rounded-[20px] border border-line text-forest" aria-label="Add gallery photos">
              {uploading === "gallery" ? <Loader2 className="h-6 w-6 animate-spin" /> : <Plus className="h-7 w-7" />}
            </button>
          )}
        </div>
      </Group>

      <Group header="About you" footer={`${f.about.trim().length}/40 characters minimum. Say what you enjoy and what a session with you is like.`}>
        <textarea value={f.about} onChange={(e) => set({ about: e.target.value })} rows={5} placeholder="I'm a lifelong Orlando local who loves…"
          className="block w-full resize-none bg-transparent px-4 py-3 text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="About you" />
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
              className="h-[46px] w-40 rounded-full border border-line px-4 text-subhead placeholder:text-charcoal/60 focus:outline-none" aria-label="Add interest" />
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
                className={clsx("flex flex-col items-center gap-1 rounded-[20px] py-3 text-footnote font-semibold", on ? "border border-forest bg-forest text-cream" : "border border-line")}>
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
              className={clsx("h-[46px] rounded-full text-footnote font-semibold", f.availability.includes(i) ? "border border-forest bg-forest text-cream" : "border border-line")}>{d[0]}</button>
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
          className="block w-full resize-none bg-transparent px-4 py-3 text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Boundaries" />
      </Group>

      {isNew && (
        <div className="px-4 pb-6 pt-6">
          <Button className="w-full" disabled={!ready || saving} onClick={publish}>{saving ? "Publishing…" : mode === "live" ? "Submit listing" : "Publish listing"}</Button>
          {!ready && <p className="mt-2 text-center text-footnote text-charcoal-60">Add a profile photo, an intro of 40+ characters, at least one activity, a way to meet and an available day.</p>}
        </div>
      )}
    </>
  );
}

function RateRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <Row label={label} right={
      <span className="flex items-center gap-1 rounded-full border border-line p-1">
        <button aria-label={`Lower ${label}`} className="h-[36px] w-8 text-title3" onClick={() => onChange(Math.max(10, value - 5))}>−</button>
        <span className="w-14 text-center text-headline tabular-nums">${value}</span>
        <button aria-label={`Raise ${label}`} className="h-[36px] w-8 text-title3" onClick={() => onChange(Math.min(200, value + 5))}>+</button>
      </span>} />
  );
}

function HourRow({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <Row label={label} right={
      <select value={value} onChange={(e) => onChange(+e.target.value)} className="h-[46px] rounded-full border border-line px-4 text-body focus:outline-none" aria-label={label}>
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((h) => <option key={h} value={h}>{h === 24 ? "Midnight" : fmtHour(h)}</option>)}
      </select>} />
  );
}
