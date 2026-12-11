"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { Button, Portrait, Sheet } from "@/components/ui";
import { categoryOf, DELIVERY, type DeliveryType } from "@/lib/services";
import { availabilityLabel, getService, priceLabel, type ServiceDetail } from "@/lib/services-api";
import { requestBooking, totalFor } from "@/lib/bookings-api";
import dynamic from "next/dynamic";
const AreaMap = dynamic(() => import("@/components/area-map").then((m) => m.AreaMap), { ssr: false, loading: () => <div className="aspect-[16/9] w-full animate-pulse rounded-[20px] bg-cream-200" /> });

const usd = (c: number) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;

export default function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { me, signedIn, showToast } = useApp();
  const [s, setS] = useState<ServiceDetail | null | undefined>(undefined);
  const [book, setBook] = useState(false);
  const [report, setReport] = useState(false);
  useEffect(() => { getService(id).then(setS).catch((e) => { showToast((e as Error).message); setS(null); }); }, [id, showToast]);

  if (s === undefined) return <div className="space-y-3 px-4 pt-2"><div className="aspect-[4/3] max-w-[720px] animate-pulse rounded-[20px] bg-cream-200" /><div className="h-8 w-2/3 animate-pulse rounded-full bg-cream-200" /></div>;
  if (s === null) return (
    <div className="px-4 pt-2">
      <h1 className="text-largetitle font-bold">Service not found</h1>
      <p className="mt-2 text-body text-charcoal-60">It may have been paused or removed.</p>
      <Link href="/explore" className="mt-4 inline-flex h-[46px] items-center rounded-full border border-line px-5 text-body">Explore services</Link>
    </div>
  );

  const st = s.student;
  const mine = st?.id === me.id;
  const cat = categoryOf(s.category);
  const facts: [string, string][] = [
    ["Price", priceLabel(s) + (s.pricing === "fixed" ? " fixed price" : "")],
    ["Where", s.delivery.map((d) => DELIVERY.find(([v]) => v === d)?.[1]).join(" or ") + (s.delivery.includes("in_person") && s.city ? `, ${s.city}${s.state ? `, ${s.state}` : ""}${s.radiusMiles ? ` (up to ${s.radiusMiles} mi)` : ""}` : "")],
    ["Availability", availabilityLabel(s.availability) + (s.availability.note ? `. ${s.availability.note}` : "")],
  ];

  return (
    <div className="min-w-0 pb-[calc(96px+var(--safe-bottom))] lg:pb-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 px-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div className="min-w-0">
          <p className="text-subhead text-charcoal-60"><Link href={`/explore?c=${s.category}`} className="hover:underline">{cat?.name}</Link>{s.subcategory ? ` · ${s.subcategory}` : ""}</p>
          <h1 className="mt-1 text-largetitle font-bold">{s.title}</h1>
          {s.status !== "active" && <p className="mt-2 inline-flex rounded-full border border-line px-3 py-1 text-subhead">{s.status === "review" ? "In review" : s.status === "paused" ? "Paused" : "Draft"}: only you can see this</p>}

          <div className="mt-5 aspect-[4/3] max-w-[720px] overflow-hidden rounded-[20px] bg-cream-200">
            {s.photos[0] ? <img src={s.photos[0]} alt="" className="h-full w-full object-cover" /> : st && <Portrait person={{ id: st.id, name: st.name, avatarUrl: st.avatarUrl }} className="h-full w-full" initialsClass="text-[64px]" />}
          </div>
          {s.photos.length > 1 && <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">{s.photos.slice(1).map((p) => <img key={p} src={p} alt="" className="h-24 w-32 shrink-0 rounded-[16px] object-cover" />)}</div>}

          <section className="mt-8 max-w-[720px]">
            <h2 className="text-title3 font-semibold">About this service</h2>
            <p className="mt-2 whitespace-pre-line text-body">{s.description}</p>
            <dl className="mt-6 space-y-4">{facts.map(([k, v]) => <div key={k}><dt className="text-subhead text-charcoal-60">{k}</dt><dd className="mt-0.5 text-body">{v}</dd></div>)}</dl>
            {s.delivery.includes("in_person") && s.lat != null && s.lng != null && (
              <div className="mt-6">
                <AreaMap lat={s.lat} lng={s.lng} miles={s.radiusMiles ?? 5} className="aspect-[16/9] w-full overflow-hidden rounded-[20px] border border-line" />
                <p className="mt-2 text-subhead text-charcoal-60">Approximate area {st?.name.split(" ")[0]} covers. The exact meeting place is agreed after booking.</p>
              </div>
            )}
            {s.category === "companionship" && <p className="mt-6 text-subhead text-charcoal-60">Companionship is strictly platonic and meets in public places or online.</p>}
            <p className="mt-6 text-subhead text-charcoal-60"><Link href="/legal/safety" className="underline underline-offset-4">Safety tips</Link>{!mine && signedIn && <> · <button type="button" onClick={() => setReport(true)} className="underline underline-offset-4">Report this service</button></>}</p>
          </section>

          <section className="mt-10 max-w-[720px]">
            <h2 className="text-title3 font-semibold">Reviews {s.reviews > 0 && s.rating != null && <span className="font-normal text-charcoal-60">★ {s.rating.toFixed(1)} · {s.reviews}</span>}</h2>
            {s.reviewList.length === 0 ? <p className="mt-2 text-body text-charcoal-60">No reviews yet.</p> : (
              <ul className="mt-3 space-y-5">{s.reviewList.map((r, i) => (
                <li key={i}><p className="text-body"><span className="font-semibold">{r.author}</span> <span className="text-charcoal-60">· {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {new Date(r.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span></p>
                  {r.body && <p className="mt-1 text-body text-charcoal-60">{r.body}</p>}</li>))}</ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          {st && (
            <Link href={`/u/${st.username}`} className="flex items-center gap-3 rounded-[20px] border border-line p-4">
              <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full"><Portrait person={{ id: st.id, name: st.name, avatarUrl: st.avatarUrl }} className="h-full w-full" initialsClass="text-[20px]" /></span>
              <span className="min-w-0">
                <span className="block truncate text-headline font-semibold">{st.name}</span>
                <span className="block truncate text-subhead text-charcoal-60">{[st.major, st.college].filter(Boolean).join(", ") || `@${st.username}`}</span>
                {st.languages.length > 0 && <span className="block truncate text-subhead text-charcoal-60">Speaks {st.languages.join(", ")}</span>}
              </span>
            </Link>
          )}
          <div className="mt-3 hidden rounded-[20px] border border-line p-4 lg:block">
            <p className="text-title3 font-semibold">{priceLabel(s)}</p>
            <p className="text-subhead text-charcoal-60">{s.jobs > 0 ? `${s.jobs} jobs done` : "New on Rent a College Student"}</p>
            <BookButton mine={mine} signedIn={signedIn} live={s.status === "active"} onBook={() => setBook(true)} className="mt-4 w-full" />
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream px-4 pb-[calc(12px+var(--safe-bottom))] pt-3 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="text-headline font-semibold">{priceLabel(s)}</p>
          <BookButton mine={mine} signedIn={signedIn} live={s.status === "active"} onBook={() => setBook(true)} className="min-w-[160px]" />
        </div>
      </div>

      <BookSheet open={book} onClose={() => setBook(false)} s={s} />
      <ReportSheet open={report} onClose={() => setReport(false)} s={s} />
    </div>
  );
}

function BookButton({ mine, signedIn, live, onBook, className }: { mine: boolean; signedIn: boolean; live: boolean; onBook: () => void; className?: string }) {
  if (mine) return <Link href={`/profile/services`} className={clsx("inline-flex h-[46px] items-center justify-center rounded-full border border-line px-5 text-body", className)}>Edit your services</Link>;
  if (!signedIn) return <Link href="/sign-in" className={clsx("inline-flex h-[46px] items-center justify-center rounded-full bg-forest px-5 text-body text-cream", className)}>Sign in to book</Link>;
  return <Button className={className} disabled={!live} onClick={onBook}>Request to book</Button>;
}

function BookSheet({ open, onClose, s }: { open: boolean; onClose: () => void; s: ServiceDetail }) {
  const { me, showToast, sendMessage } = useApp();
  const router = useRouter();
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState("10:00");
  const [hours, setHours] = useState(2);
  const [delivery, setDelivery] = useState<DeliveryType>(s.delivery[0]);
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = totalFor(s, s.pricing === "hourly" ? hours : null);
  const inPerson = delivery === "in_person";

  const submit = async () => {
    const starts = new Date(`${date}T${time}`);
    if (!(starts.getTime() > Date.now())) { showToast("Pick a future date and time"); return; }
    if (inPerson && location.trim().length < 3) { showToast("Add where to meet"); return; }
    if (!adult) { showToast("Confirm you're 18 or older and agree to the rules"); return; }
    setBusy(true);
    try {
      await requestBooking(s, me, { startsAt: starts.toISOString(), hours: s.pricing === "hourly" ? hours : null, delivery, location: location.trim(), note: note.trim() });
      const when = starts.toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      if (s.student) await sendMessage(s.student.id, `Booking request: ${s.title}, ${when}${s.pricing === "hourly" ? `, ${hours} hr` : ""}.${note.trim() ? ` ${note.trim()}` : ""}`).catch(() => null);
      showToast("Request sent");
      onClose();
      router.push("/bookings");
    } catch (e) { showToast((e as Error).message); } finally { setBusy(false); }
  };

  const input = "h-[46px] w-full rounded-full border border-line bg-cream px-4 text-body focus:outline-none";
  return (
    <Sheet open={open} onClose={onClose} title="Request to book" detent="large">
      <div className="space-y-5 px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
        <p className="text-body text-charcoal-60">{s.title} with {s.student?.name}. You won&apos;t pay until {s.student?.name.split(" ")[0]} accepts.</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className="mb-1.5 block text-headline">Date</span><input type="date" min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} className={input} /></label>
          <label className="block"><span className="mb-1.5 block text-headline">Time</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={input} /></label>
        </div>
        {s.pricing === "hourly" && (
          <fieldset><legend className="mb-1.5 text-headline">Hours</legend>
            <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 6, 8].map((h) => <button key={h} type="button" aria-pressed={hours === h} onClick={() => setHours(h)}
              className={clsx("pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body", hours === h ? "border-forest bg-forest text-cream" : "border-line")}>{h} hr</button>)}</div>
          </fieldset>
        )}
        {s.delivery.length > 1 && (
          <fieldset><legend className="mb-1.5 text-headline">How</legend>
            <div className="flex gap-2">{s.delivery.map((d) => <button key={d} type="button" aria-pressed={delivery === d} onClick={() => setDelivery(d)}
              className={clsx("pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body", delivery === d ? "border-forest bg-forest text-cream" : "border-line")}>{DELIVERY.find(([v]) => v === d)?.[1]}</button>)}</div>
          </fieldset>
        )}
        {inPerson && <label className="block"><span className="mb-1.5 block text-headline">Where</span><input value={location} onChange={(e) => setLocation(e.target.value.slice(0, 200))} placeholder={s.category === "companionship" ? "A public place, like a café or park" : "Address or meeting spot"} className={input} /></label>}
        <label className="block"><span className="mb-1.5 block text-headline">Details</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 1000))} rows={3} placeholder="What you need help with" className="w-full resize-none rounded-[20px] border border-line bg-cream p-4 text-body focus:outline-none" /></label>

        <div className="rounded-[20px] border border-line p-4">
          <div className="flex justify-between text-body"><span>{s.pricing === "hourly" ? `${priceLabel(s)} × ${hours} hr` : "Fixed price"}</span><span className="font-semibold">{usd(total)}</span></div>
          <p className="mt-1 text-subhead text-charcoal-60">You pay when the student accepts. The money is held until you mark the job complete. No booking fees.</p>
        </div>

        <label className="flex items-start gap-3 text-body">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-forest" />
          <span>I&apos;m 18 or older and agree to the <Link href="/legal/guidelines" className="underline underline-offset-4">community rules</Link>: lawful, non-sexual services only{s.category === "companionship" ? ", and companionship is platonic and in public places" : ""}.</span>
        </label>
        <Button className="w-full" disabled={busy} onClick={submit}>{busy ? "Sending…" : `Send request · ${usd(total)}`}</Button>
      </div>
    </Sheet>
  );
}

const REASONS = ["Sexual or inappropriate", "Illegal or dangerous", "Academic dishonesty", "Scam or asks to pay outside the app", "Misleading", "Something else"];
function ReportSheet({ open, onClose, s }: { open: boolean; onClose: () => void; s: ServiceDetail }) {
  const { report, showToast } = useApp();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title="Report this service" detent="auto">
      <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
        <p className="text-body text-charcoal-60">We review every report. The student isn&apos;t told who reported them.</p>
        <div className="mt-4 flex flex-wrap gap-2">{REASONS.map((r) => <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)}
          className={clsx("pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body", reason === r ? "border-forest bg-forest text-cream" : "border-line")}>{r}</button>)}</div>
        <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 1000))} rows={3} placeholder="Anything else we should know" aria-label="Details"
          className="mt-3 w-full resize-none rounded-[20px] border border-line p-4 text-body focus:outline-none" />
        <Button className="mt-3 w-full" disabled={!reason} onClick={async () => {
          if (!s.student) return;
          await report({ subjectId: s.student.id, reason, details: `Service ${s.id} (${s.title}). ${details}`.trim() });
          showToast("Thanks. We'll review it."); onClose(); setReason(""); setDetails("");
        }}>Send report</Button>
      </div>
    </Sheet>
  );
}
