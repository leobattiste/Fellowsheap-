"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { Button, Sheet } from "@/components/ui";
import { Search, SlidersHorizontal } from "@/components/hi";
import { ServiceCard } from "@/components/service-card";
import { LocationInput } from "@/components/location";
import type { Place } from "@/lib/geo";
import { CATEGORIES, SORTS, type DeliveryType, type PricingType } from "@/lib/services";
import { DAYS, DAY_LABEL, browseServices, type Day, type Service } from "@/lib/services-api";

type Sort = (typeof SORTS)[number][0];
interface Filters { delivery: DeliveryType | ""; place: Place | null; miles: number; min: string; max: string; pricing: PricingType | ""; when: "" | "today" | "tomorrow" | Day; college: string; language: string; rating: number; sort: Sort }
const NONE: Filters = { delivery: "", place: null, miles: 25, min: "", max: "", pricing: "", when: "", college: "", language: "", rating: 0, sort: "recommended" };
const dayOf = (offset: number) => DAYS[(new Date(Date.now() + offset * 864e5).getDay() + 6) % 7];
const norm = (x: string) => x.toLowerCase().trim();

export default function Page() { return <Suspense><Explore /></Suspense>; }

function Explore() {
  const { me, showToast } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const cat = params.get("c");
  const sub = params.get("s");
  const [all, setAll] = useState<Service[] | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filters>(NONE);
  const [draft, setDraft] = useState<Filters>(NONE);
  const [open, setOpen] = useState(false);

  const near = f.place ? { lat: f.place.lat, lng: f.place.lng } : null;
  const nearKey = near ? `${near.lat},${near.lng}` : "";
  useEffect(() => { setAll(null); browseServices({ near }).then(setAll).catch((e) => { showToast((e as Error).message); setAll([]); }); }, [nearKey, showToast]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (c: string | null, s?: string | null) => {
    const u = new URLSearchParams(); if (c) u.set("c", c); if (s) u.set("s", s);
    router.replace(`/explore${u.size ? `?${u}` : ""}`, { scroll: false });
  };

  // Only show categories and subcategories that have live services.
  const live = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const s of all ?? []) { if (!m.has(s.category)) m.set(s.category, new Set()); if (s.subcategory) m.get(s.category)!.add(s.subcategory); }
    return m;
  }, [all]);
  const cats = CATEGORIES.filter((c) => live.has(c.slug));
  const current = CATEGORIES.find((c) => c.slug === cat);
  const subs = current ? current.subs.filter((x) => live.get(current.slug)?.has(x)) : [];

  const results = useMemo(() => {
    if (!all) return null;
    const words = norm(q).split(/\s+/).filter(Boolean);
    const want = f.when === "today" ? dayOf(0) : f.when === "tomorrow" ? dayOf(1) : f.when || null;
    const min = Number(f.min) * 100 || 0, max = Number(f.max) * 100 || Infinity;
    const list = all.filter((s) => {
      if (cat && s.category !== cat) return false;
      if (sub && s.subcategory !== sub) return false;
      if (words.length) { const hay = norm([s.title, s.description, s.subcategory, s.student?.name, s.student?.college, s.student?.major, CATEGORIES.find((c) => c.slug === s.category)?.name].join(" ")); if (!words.every((w) => hay.includes(w))) return false; }
      if (f.delivery && !s.delivery.includes(f.delivery)) return false;
      if (f.place && !(s.delivery.includes("remote") && f.delivery !== "in_person") && !(s.distanceMiles != null && s.distanceMiles <= f.miles + (s.radiusMiles ?? 0))) return false;
      if (s.priceCents < min || s.priceCents > max) return false;
      if (f.pricing && s.pricing !== f.pricing) return false;
      if (want && s.availability.days.length && !s.availability.days.includes(want)) return false;
      if (f.college && !norm(s.student?.college ?? "").includes(norm(f.college))) return false;
      if (f.language && !(s.student?.languages ?? []).some((l) => norm(l).includes(norm(f.language)))) return false;
      if (f.rating && (s.rating ?? 0) < f.rating) return false;
      return true;
    });
    const dist = (s: Service) => s.distanceMiles ?? (me.city && norm(s.city ?? "") === norm(me.city) ? 0 : s.delivery.includes("remote") ? 500 : 1000);
    const by: Record<Sort, (a: Service, b: Service) => number> = {
      recommended: (a, b) => (b.rating ?? 0) * Math.log2(2 + b.reviews) - (a.rating ?? 0) * Math.log2(2 + a.reviews),
      nearest: (a, b) => dist(a) - dist(b),
      price: (a, b) => a.priceCents - b.priceCents,
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviews - a.reviews,
      new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    };
    return [...list].sort(by[f.sort]);
  }, [all, q, f, cat, sub, me.city]);

  const active = (Object.keys(NONE) as (keyof Filters)[]).filter((k) => k !== "sort" && k !== "miles" && f[k] !== NONE[k]).length + (f.sort !== "recommended" ? 1 : 0);
  const chip = (on: boolean) => clsx("pressable inline-flex h-[40px] shrink-0 items-center rounded-full border px-4 text-body", on ? "border-forest bg-forest text-cream" : "border-line");

  return (
    <div className="min-w-0 pb-10">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Explore</h1></div>
      <p className="px-4 text-body text-charcoal-60">What do you need help with?</p>

      <div className="mt-4 flex gap-2 px-4">
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2 rounded-full border border-line px-4">
          <Search className="h-5 w-5 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services, skills or schools" aria-label="Search services"
            className="min-w-0 flex-1 bg-transparent text-body placeholder:text-charcoal/40 focus:outline-none" />
        </label>
        <button type="button" onClick={() => { setDraft(f); setOpen(true); }} aria-label={`Filters${active ? `, ${active} on` : ""}`}
          className="pressable relative grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line">
          <SlidersHorizontal className="h-5 w-5" />
          {active > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-forest px-1 text-[12px] text-cream">{active}</span>}
        </button>
      </div>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-4">
        <button type="button" className={chip(!cat)} onClick={() => go(null)}>All</button>
        {cats.map((c) => <button key={c.slug} type="button" className={chip(cat === c.slug)} onClick={() => go(c.slug)}>{c.short}</button>)}
      </div>
      {subs.length > 0 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-4">
          {subs.map((x) => <button key={x} type="button" className={chip(sub === x)} onClick={() => go(cat, sub === x ? null : x)}>{x}</button>)}
        </div>
      )}

      {results === null ? (
        <div className="mt-6 grid gap-2.5 px-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-[20px] bg-cream-200" />)}</div>
      ) : results.length === 0 ? (
        <div className="mt-8 px-4">
          <h2 className="text-title3 font-semibold">{all?.length ? "No matches" : "No services yet"}</h2>
          <p className="mt-1 max-w-[520px] text-body text-charcoal-60">{all?.length ? "Try another category, a wider price range or fewer filters." : "Students are setting up their services. Check back soon."}</p>
          {all?.length ? <Button variant="tinted" className="mt-4 w-fit" onClick={() => { setQ(""); setF(NONE); go(null); }}>Clear search and filters</Button> : null}
        </div>
      ) : (
        <>
          <p className="mt-5 px-4 text-subhead text-charcoal-60">{results.length} {results.length === 1 ? "service" : "services"}{f.place ? ` within ${f.miles} mi of ${f.place.label.split(",").slice(0, 2).join(",")}, plus remote` : ""}</p>
          <div className="mt-2 grid gap-2.5 px-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{results.map((s) => <ServiceCard key={s.id} s={s} />)}</div>
        </>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters" detent="large">
        <div className="space-y-6 px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          <FilterRow label="Service type">{([["", "Any"], ["in_person", "In person"], ["remote", "Remote"]] as const).map(([v, l]) => <button key={l} type="button" className={chip(draft.delivery === v)} onClick={() => setDraft({ ...draft, delivery: v })}>{l}</button>)}</FilterRow>
          <FilterRow label="Location">
            <div className="w-full"><LocationInput value={draft.place?.label ?? ""} placeholder="City, address or campus" onPick={(p) => setDraft({ ...draft, place: p })} onClear={() => setDraft({ ...draft, place: null })} onError={showToast} /></div>
            {draft.place && [5, 10, 25, 50].map((m) => <button key={m} type="button" className={chip(draft.miles === m)} onClick={() => setDraft({ ...draft, miles: m })}>Within {m} mi</button>)}
          </FilterRow>
          <FilterRow label="Price">
            <div className="flex w-full items-center gap-2">
              <input inputMode="decimal" value={draft.min} onChange={(e) => setDraft({ ...draft, min: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="Min $" aria-label="Minimum price" className="h-[46px] min-w-0 flex-1 rounded-full border border-line px-4 text-body focus:outline-none" />
              <span className="text-charcoal-60">to</span>
              <input inputMode="decimal" value={draft.max} onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="Max $" aria-label="Maximum price" className="h-[46px] min-w-0 flex-1 rounded-full border border-line px-4 text-body focus:outline-none" />
            </div>
          </FilterRow>
          <FilterRow label="Pricing">{([["", "Any"], ["hourly", "Hourly"], ["fixed", "Fixed price"]] as const).map(([v, l]) => <button key={l} type="button" className={chip(draft.pricing === v)} onClick={() => setDraft({ ...draft, pricing: v })}>{l}</button>)}</FilterRow>
          <FilterRow label="Availability">
            {([["", "Any day"], ["today", "Today"], ["tomorrow", "Tomorrow"]] as const).map(([v, l]) => <button key={l} type="button" className={chip(draft.when === v)} onClick={() => setDraft({ ...draft, when: v })}>{l}</button>)}
            {DAYS.map((d) => <button key={d} type="button" className={chip(draft.when === d)} onClick={() => setDraft({ ...draft, when: d })}>{DAY_LABEL[d]}</button>)}
          </FilterRow>
          <FilterRow label="College"><input value={draft.college} onChange={(e) => setDraft({ ...draft, college: e.target.value })} placeholder="College or university" className="h-[46px] w-full rounded-full border border-line px-4 text-body focus:outline-none" /></FilterRow>
          <FilterRow label="Language"><input value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })} placeholder="Spanish" className="h-[46px] w-full rounded-full border border-line px-4 text-body focus:outline-none" /></FilterRow>
          <FilterRow label="Rating">{[[0, "Any"], [4, "4+ stars"], [4.5, "4.5+ stars"]].map(([v, l]) => <button key={l} type="button" className={chip(draft.rating === v)} onClick={() => setDraft({ ...draft, rating: v as number })}>{l}</button>)}</FilterRow>
          <FilterRow label="Sort by">{SORTS.map(([v, l]) => <button key={v} type="button" className={chip(draft.sort === v)} onClick={() => setDraft({ ...draft, sort: v })}>{l}</button>)}</FilterRow>
          <div className="flex gap-2">
            <Button variant="tinted" className="flex-1" onClick={() => setDraft(NONE)}>Clear</Button>
            <Button className="flex-1" onClick={() => { setF(draft); setOpen(false); }}>Show results</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <fieldset className="min-w-0"><legend className="mb-2 text-headline">{label}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>;
}
