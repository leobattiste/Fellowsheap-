"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { Avatar, Button, Sheet } from "@/components/ui";
import { Search, SlidersHorizontal, ArrowUpDown, ChevronDown, Grid, X } from "@/components/hi";
import { LocationInput } from "@/components/location";
import type { Place } from "@/lib/geo";
import { CATEGORIES, categoryOf, type DeliveryType, type PricingType } from "@/lib/services";
import { DAYS, DAY_LABEL, browseServices, priceLabel, profileHref, type Day, type Service, type ServiceStudent } from "@/lib/services-api";

const SORTS = [["relevance", "Relevance"], ["rating", "Highest rated"], ["nearest", "Nearest"], ["price", "Lowest price"], ["new", "Recently joined"]] as const;
type Sort = (typeof SORTS)[number][0];
interface Filters { place: Place | null; miles: number; category: string; sub: string; delivery: DeliveryType | ""; pricing: PricingType | ""; when: "" | "today" | "tomorrow" | Day; language: string; rating: number }
const NONE: Filters = { place: null, miles: 25, category: "", sub: "", delivery: "", pricing: "", when: "", language: "", rating: 0 };
const dayOf = (offset: number) => DAYS[(new Date(Date.now() + offset * 864e5).getDay() + 6) % 7];
const norm = (x: string) => x.toLowerCase().trim();

/** A student and the live services of theirs that match the current filters. */
interface StudentResult { score: number; student: ServiceStudent; services: Service[]; from: Service; rating: number | null; reviews: number; distance: number | null; joined: string; remote: boolean; city: string | null }

/** How well a service matches the search words. Name and title count most, then subcategory and category, then school and description. */
function scoreOf(s: Service, words: string[]): number {
  if (!words.length) return 0;
  const fields: [string, number][] = [
    [`${s.student?.name ?? ""} ${s.student?.username ?? ""}`, 6], [s.title, 5], [`${s.subcategory ?? ""} ${categoryOf(s.category)?.name ?? ""}`, 4],
    [`${s.student?.college ?? ""} ${s.student?.major ?? ""}`, 2], [s.description, 1],
  ];
  let score = 0;
  for (const w of words) for (const [text, weight] of fields) {
    const t = norm(text);
    if (new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(t)) score += weight * 2; else if (t.includes(w)) score += weight;
  }
  return score;
}

function group(list: Service[], words: string[]): StudentResult[] {
  const by = new Map<string, Service[]>();
  for (const s of list) { if (!s.student) continue; by.set(s.studentId, [...(by.get(s.studentId) ?? []), s]); }
  return [...by.values()].map((services) => {
    const reviews = services.reduce((n, s) => n + s.reviews, 0);
    const stars = services.reduce((n, s) => n + (s.rating ?? 0) * s.reviews, 0);
    const dists = services.map((s) => s.distanceMiles).filter((d): d is number => d != null);
    return {
      score: Math.max(...services.map((s) => scoreOf(s, words))), student: services[0].student!, services,
      from: services.reduce((a, b) => (b.priceCents < a.priceCents ? b : a)),
      rating: reviews ? stars / reviews : null, reviews,
      distance: dists.length ? Math.min(...dists) : null,
      joined: services.map((s) => s.createdAt).sort()[0],
      remote: services.some((s) => s.delivery.includes("remote")),
      city: services.find((s) => s.delivery.includes("in_person") && s.city)?.city ?? null,
    };
  });
}

export default function Page() { return <Suspense><Students /></Suspense>; }

function Students() {
  const { me, showToast } = useApp();
  const params = useSearchParams();
  const [all, setAll] = useState<Service[] | null>(null);
  const [q, setQ] = useState("");
  const start = { ...NONE, category: params.get("c") ?? "" };
  const [f, setF] = useState<Filters>(start);
  const [draft, setDraft] = useState<Filters>(start);
  const [sortChoice, setSort] = useState<Sort>("relevance");
  const searching = q.trim().length > 0;
  // Relevance only means something while searching; otherwise it falls back to Highest rated.
  const sort: Sort = !searching && sortChoice === "relevance" ? "rating" : sortChoice;
  const sorts = SORTS.filter(([v]) => searching || v !== "relevance");
  const [open, setOpen] = useState(false);

  const near = f.place ? { lat: f.place.lat, lng: f.place.lng } : null;
  const nearKey = near ? `${near.lat},${near.lng}` : "";
  useEffect(() => { setAll(null); browseServices({ near }).then(setAll).catch((e) => { showToast((e as Error).message); setAll([]); }); }, [nearKey, showToast]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dropdown options only list what live students actually offer.
  const options = useMemo(() => {
    const cats = new Map<string, Set<string>>(); const langs = new Set<string>();
    for (const s of all ?? []) {
      if (!cats.has(s.category)) cats.set(s.category, new Set());
      if (s.subcategory) cats.get(s.category)!.add(s.subcategory);
      for (const l of s.student?.languages ?? []) if (l.trim()) langs.add(l.trim());
    }
    return { cats, langs: [...langs].sort((a, b) => a.localeCompare(b)) };
  }, [all]);

  const results = useMemo(() => {
    if (!all) return null;
    const words = norm(q).split(/\s+/).filter(Boolean);
    const want = f.when === "today" ? dayOf(0) : f.when === "tomorrow" ? dayOf(1) : f.when || null;
    const matching = all.filter((s) => {
      if (f.category && s.category !== f.category) return false;
      if (f.sub && s.subcategory !== f.sub) return false;
      if (words.length) { const hay = norm([s.title, s.description, s.subcategory, s.student?.name, s.student?.username, s.student?.college, s.student?.major, categoryOf(s.category)?.name].join(" ")); if (!words.every((w) => hay.includes(w))) return false; }
      if (f.delivery && !s.delivery.includes(f.delivery)) return false;
      if (f.place && !(s.delivery.includes("remote") && f.delivery !== "in_person") && !(s.distanceMiles != null && s.distanceMiles <= f.miles + (s.radiusMiles ?? 0))) return false;
      if (f.pricing && s.pricing !== f.pricing) return false;
      if (want && s.availability.days.length && !s.availability.days.includes(want)) return false;
      if (f.language && !(s.student?.languages ?? []).some((l) => norm(l) === norm(f.language))) return false;
      return true;
    });
    const list = group(matching, words).filter((r) => !f.rating || (r.rating ?? 0) >= f.rating);
    const dist = (r: StudentResult) => r.distance ?? (me.city && norm(r.city ?? "") === norm(me.city) ? 0 : r.remote ? 500 : 1000);
    const by: Record<Sort, (a: StudentResult, b: StudentResult) => number> = {
      relevance: (a, b) => b.score - a.score || (b.rating ?? 0) - (a.rating ?? 0),
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviews - a.reviews,
      nearest: (a, b) => dist(a) - dist(b),
      price: (a, b) => a.from.priceCents - b.from.priceCents,
      new: (a, b) => b.joined.localeCompare(a.joined),
    };
    return list.sort(by[sort]);
  }, [all, q, f, sort, me.city]);

  // Category lives on its own button, so the filter badge counts everything else.
  const active = (Object.keys(NONE) as (keyof Filters)[]).filter((k) => !["miles", "category", "sub"].includes(k) && f[k] !== NONE[k]).length;
  const [catOpen, setCatOpen] = useState(false);
  const pickCategory = (category: string, sub = "") => { setF((x) => ({ ...x, category, sub })); setCatOpen(false); };
  const catLabel = f.category ? [categoryOf(f.category)?.name, f.sub].filter(Boolean).join(" › ") : "";
  const iconBtn = "pressable relative grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line";

  return (
    <div className="min-w-0 overflow-x-clip pb-10">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Students</h1></div>
      <p className="px-4 text-body text-charcoal-60">Find a college student to help with what you need.</p>

      <div className="mt-4 flex gap-2 px-4">
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2 rounded-full border border-line px-4">
          <Search className="h-5 w-5 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students, skills or schools" aria-label="Search students"
            className="min-w-0 flex-1 bg-transparent text-body placeholder:text-charcoal/40 focus:outline-none" />
        </label>
        <button type="button" onClick={() => setCatOpen(true)} aria-label={`Categories${catLabel ? `: ${catLabel}` : ""}`} className={iconBtn}>
          <Grid className="h-5 w-5" />
          {f.category && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-forest" />}
        </button>
        <button type="button" onClick={() => { setDraft(f); setOpen(true); }} aria-label={`Filters${active ? `, ${active} on` : ""}`} className={iconBtn}>
          <SlidersHorizontal className="h-5 w-5" />
          {active > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-forest px-1 text-[12px] text-cream">{active}</span>}
        </button>
        {/* Sort: the icon is the button; the browser's own dropdown opens on tap. */}
        <label className={iconBtn}>
          <ArrowUpDown className="pointer-events-none h-5 w-5" />
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by" className="absolute inset-0 cursor-pointer appearance-none opacity-0">
            {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {catLabel && (
        <div className="mt-3 px-4">
          <button type="button" onClick={() => pickCategory("")} className="pressable inline-flex h-[40px] max-w-full items-center gap-1.5 rounded-full border border-line pl-4 pr-3 text-body" aria-label={`Clear ${catLabel}`}>
            <span className="truncate">{catLabel}</span><X className="h-4 w-4 shrink-0 text-charcoal-60" />
          </button>
        </div>
      )}

      {results === null ? (
        <div className="mt-6 grid gap-2.5 px-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[114px] animate-pulse rounded-[20px] bg-cream-200" />)}</div>
      ) : results.length === 0 ? (
        <div className="mt-8 px-4">
          <h2 className="text-title3 font-semibold">{all?.length ? "No matches" : "No students yet"}</h2>
          <p className="mt-1 max-w-[520px] text-body text-charcoal-60">{all?.length ? "Try a different search or fewer filters." : "Students are setting up their profiles. Check back soon."}</p>
          {all?.length ? <Button variant="tinted" className="mt-4 w-fit" onClick={() => { setQ(""); setF(NONE); }}>Clear search and filters</Button> : null}
        </div>
      ) : (
        <>
          {searching ? <p className="mt-5 px-4 text-subhead text-charcoal-60">{results.length} {results.length === 1 ? "student" : "students"}{f.place ? ` within ${f.miles} mi of ${f.place.label.split(",").slice(0, 2).join(",")}, plus remote` : ""} · {SORTS.find(([v]) => v === sort)![1]}</p> : <div className="mt-5" />}
          <div className="mt-2 grid gap-2.5 px-4 md:grid-cols-2 xl:grid-cols-3">{results.map((r) => <StudentCard key={r.student.id} r={r} />)}</div>
        </>
      )}

      <CategorySheet open={catOpen} onClose={() => setCatOpen(false)} value={f} pick={pickCategory} />

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters" detent="large">
        <div className="space-y-5 px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-headline">Location</legend>
            <LocationInput value={draft.place?.label ?? ""} placeholder="City, address or campus" onPick={(p) => setDraft({ ...draft, place: p })} onClear={() => setDraft({ ...draft, place: null })} onError={showToast} />
            {draft.place && <div className="mt-2"><Dropdown label="Distance" value={String(draft.miles)} onChange={(v) => setDraft({ ...draft, miles: Number(v) })} options={[5, 10, 25, 50].map((m) => [String(m), `Within ${m} mi`])} /></div>}
          </fieldset>
          <Dropdown label="Service type" value={draft.delivery} onChange={(v) => setDraft({ ...draft, delivery: v as Filters["delivery"] })} any="Any" options={[["in_person", "In person"], ["remote", "Remote"]]} />
          <Dropdown label="Pricing" value={draft.pricing} onChange={(v) => setDraft({ ...draft, pricing: v as Filters["pricing"] })} any="Any" options={[["hourly", "Hourly"], ["fixed", "Fixed price"]]} />
          <Dropdown label="Availability" value={draft.when} onChange={(v) => setDraft({ ...draft, when: v as Filters["when"] })} any="Any day"
            options={[["today", "Today"], ["tomorrow", "Tomorrow"], ...DAYS.map((d) => [d, DAY_LABEL[d]] as [string, string])]} />
          {options.langs.length > 0 && <Dropdown label="Language" value={draft.language} onChange={(v) => setDraft({ ...draft, language: v })} any="Any" options={options.langs.map((l) => [l, l])} />}
          <Dropdown label="Rating" value={draft.rating ? String(draft.rating) : ""} onChange={(v) => setDraft({ ...draft, rating: Number(v) || 0 })} any="Any"
            options={[["3.5", "3.5+ stars"], ["4", "4.0+ stars"], ["4.5", "4.5+ stars"]]} />
          <div className="flex gap-2 pt-1">
            <Button variant="tinted" className="flex-1" onClick={() => setDraft({ ...NONE, category: f.category, sub: f.sub })}>Clear</Button>
            <Button className="flex-1" onClick={() => { setF({ ...draft, category: f.category, sub: f.sub }); setOpen(false); }}>Show results</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/** Main categories, alphabetical; tap one to see its subcategories. Picking applies right away. */
function CategorySheet({ open, onClose, value, pick }: { open: boolean; onClose: () => void; value: Filters; pick: (category: string, sub?: string) => void }) {
  const [expanded, setExpanded] = useState<string>("");
  useEffect(() => { if (open) setExpanded(value.category); }, [open, value.category]);
  const chip = (on: boolean) => clsx("pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body", on ? "border-forest bg-forest text-cream" : "border-line");
  return (
    <Sheet open={open} onClose={onClose} title="Categories" detent="large">
      <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
        <button type="button" onClick={() => pick("")} className={clsx(chip(!value.category), "mb-3")}>All categories</button>
        <ul className="divide-y divide-line border-y border-line">
          {CATEGORIES.map((c) => {
            const isOpen = expanded === c.slug;
            return (
              <li key={c.slug}>
                <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? "" : c.slug)} className="flex min-h-[52px] w-full items-center justify-between gap-3 text-left">
                  <span className={clsx("text-body", value.category === c.slug && "font-semibold")}>{c.name}</span>
                  <ChevronDown className={clsx("h-5 w-5 shrink-0 text-charcoal-60 transition-transform", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <div className="flex flex-wrap gap-2 pb-4">
                    <button type="button" onClick={() => pick(c.slug)} className={chip(value.category === c.slug && !value.sub)}>All {c.short}</button>
                    {c.subs.map((sub) => (
                      <button key={sub} type="button" onClick={() => pick(c.slug, sub)} className={chip(value.category === c.slug && value.sub === sub)}>
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}

/** A native browser dropdown with a label above it. */
function Dropdown({ label, value, onChange, options, any }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; any?: string }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-headline">{label}</span>
      <span className="relative block">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="h-[46px] w-full appearance-none rounded-full border border-line bg-transparent pl-4 pr-11 text-body focus:outline-none">
          {any !== undefined && <option value="">{any}</option>}
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-charcoal-60" />
      </span>
    </label>
  );
}

function StudentCard({ r }: { r: StudentResult }) {
  const st = r.student;
  const services = [...new Set(r.services.map((s) => s.subcategory || categoryOf(s.category)?.short).filter(Boolean))];
  const local = r.services.find((s) => s.delivery.includes("in_person") && s.city);
  const where = local ? [local.city, local.state].filter(Boolean).join(", ") : r.remote ? "Remote" : "";
  return (
    <Link href={profileHref(st)} className="pressable flex min-w-0 items-center gap-3.5 rounded-[20px] border border-line p-3">
      <Avatar person={{ id: st.id, name: st.name, avatarUrl: st.avatarUrl }} size={88} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-headline font-semibold">{st.name}</h3>
        <p className="line-clamp-2 text-body text-charcoal">{services.join(", ")}</p>
        <p className="truncate text-subhead text-charcoal-60">From {priceLabel(r.from)}{where ? ` · ${where}` : ""}</p>
      </div>
    </Link>
  );
}
