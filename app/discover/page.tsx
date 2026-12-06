"use client";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "@/components/hi";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { ACTIVITIES } from "@/lib/demo-data";
import type { ActivityId, Fellow } from "@/lib/types";
import { Segmented, Chip, Sheet, Group, Row, Switch, Button, Empty } from "@/components/ui";
import { FellowTile, FellowFeature, lowestRate } from "@/components/fellow-card";
import { ACTIVITY_ICON } from "@/components/icons";

type Mode = "all" | "in_person" | "online";
type Sort = "recommended" | "nearest" | "recent" | "low" | "high" | "top";
type When = "any" | "today" | "tomorrow";

const SORTS: { v: Sort; l: string }[] = [
  { v: "recommended", l: "Recommended" }, { v: "nearest", l: "Nearest" }, { v: "recent", l: "Recently joined" },
  { v: "low", l: "Lowest rate" }, { v: "high", l: "Highest rate" }, { v: "top", l: "Top rated" },
];

interface Filters {
  distance: number | null; maxRate: number; when: When; languages: string[]; verified: boolean; minRating: number; ageMin: number; ageMax: number;
}
const DEFAULT: Filters = { distance: null, maxRate: 60, when: "any", languages: [], verified: false, minRating: 0, ageMin: 18, ageMax: 80 };

export default function Discover() {
  const { fellows, me } = useApp();
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<Mode>("all");
  const [activity, setActivity] = useState<ActivityId | null>(null);
  const [sort, setSort] = useState<Sort>("recommended");
  const [filters, setFilters] = useState<Filters>(DEFAULT);
  const [sheet, setSheet] = useState<null | "filters">(null);

  const allLanguages = useMemo(() => Array.from(new Set(fellows.flatMap((f) => f.languages))).sort(), [fellows]);
  const activeFilterCount =
    (filters.distance ? 1 : 0) + (filters.maxRate < 60 ? 1 : 0) + (filters.when !== "any" ? 1 : 0) + filters.languages.length +
    (filters.verified ? 1 : 0) + (filters.minRating ? 1 : 0) + (filters.ageMin > 18 || filters.ageMax < 80 ? 1 : 0) +
    (mode !== "all" ? 1 : 0) + (activity ? 1 : 0) + (sort !== "recommended" ? 1 : 0);
  const resetAll = () => { setFilters(DEFAULT); setActivity(null); setMode("all"); setSort("recommended"); };

  const list = useMemo(() => {
    const day = new Date().getDay();
    const needle = q.trim().toLowerCase();
    let r = fellows.filter((f) => {
      if (mode === "in_person" && !f.meeting.includes("in_person")) return false;
      if (mode === "online" && !f.meeting.some((m) => m !== "in_person")) return false;
      if (activity && !f.activities.includes(activity)) return false;
      if (needle && ![f.displayName, f.city, f.about, ...f.interests, ...f.languages].join(" ").toLowerCase().includes(needle)) return false;
      if (filters.distance && (f.distanceMi === undefined || f.distanceMi > filters.distance)) return false;
      if (lowestRate(f) > filters.maxRate) return false;
      if (filters.when === "today" && !f.availability.includes(day)) return false;
      if (filters.when === "tomorrow" && !f.availability.includes((day + 1) % 7)) return false;
      if (filters.languages.length && !filters.languages.some((l) => f.languages.includes(l))) return false;
      if (filters.verified && !f.verified) return false;
      if (filters.minRating && f.rating < filters.minRating) return false;
      if (f.age < filters.ageMin || f.age > filters.ageMax) return false;
      return true;
    });
    const by: Record<Sort, (a: Fellow, b: Fellow) => number> = {
      recommended: (a, b) => b.rating * Math.log(b.reviewCount + 2) - a.rating * Math.log(a.reviewCount + 2),
      nearest: (a, b) => (a.distanceMi ?? 999) - (b.distanceMi ?? 999),
      recent: (a, b) => +new Date(b.joined) - +new Date(a.joined),
      low: (a, b) => lowestRate(a) - lowestRate(b),
      high: (a, b) => lowestRate(b) - lowestRate(a),
      top: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    };
    return [...r].sort(by[sort]);
  }, [fellows, q, mode, activity, filters, sort]);

  const featured = useMemo(() => {
    // "Near me": nearest first by distance; without distance data, Friends in my city come first.
    const rank = (f: Fellow) => f.distanceMi ?? (f.city === me.city ? 500 : 1000);
    return [...fellows].sort((a, b) => rank(a) - rank(b) || b.rating - a.rating).slice(0, 6);
  }, [fellows, me.city]);
  const browsing = !q && activeFilterCount === 0;

  return (
    <>
      <div className="px-4 pb-2 pt-0.5">
          <h2 className="font-serif text-largetitle">Friends</h2>
        </div>
        <div className="flex items-center gap-2 px-4 pb-2">
          <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2 rounded-full border border-line px-4">
            <Search className="h-6 w-6 text-charcoal-60" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Interests, places, languages"
              className="h-full min-w-0 flex-1 bg-transparent text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Search Friends" />
            {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 rounded-full border border-line p-0.5 text-charcoal-60" /></button>}
          </label>
          <button aria-label="Filters and sorting" onClick={() => setSheet("filters")} className="pressable relative grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line">
            <SlidersHorizontal className="h-6 w-6" />
            {activeFilterCount > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[10px] font-bold text-cream">{activeFilterCount}</span>}
          </button>
        </div>

      {browsing && featured.length > 0 && (
        <section className="mt-5">
          <div className="flex items-baseline justify-between px-4">
            <h2 className="text-title3 font-semibold">Near me</h2>
            <span className="text-subhead text-charcoal-60">{me.city}</span>
          </div>
          <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1">
            {featured.map((f) => <FellowFeature key={f.id} f={f} />)}
          </div>
        </section>
      )}

      <section className="mt-6 px-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-title3 font-semibold">{browsing ? "All Friends" : `${list.length} ${list.length === 1 ? "Friend" : "Friends"}`}</h2>
        </div>
        {list.length ? (
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5">
            {list.map((f) => <FellowTile key={f.id} f={f} />)}
          </div>
        ) : (
          <Empty icon={<Search className="h-6 w-6" />} title="No Friends match" text="Try widening the distance, raising the rate limit or clearing an activity."
            action={<Button variant="tinted" onClick={() => { resetAll(); setQ(""); }}>Clear all filters</Button>} />
        )}
      </section>

      {!me.membership && (
        <p className="px-8 pt-8 text-center text-footnote text-charcoal-60">
          You&apos;re previewing Friends. Full profiles, messaging and booking come with membership.
        </p>
      )}

      <Sheet open={sheet === "filters"} onClose={() => setSheet(null)} title="Filters">
        <FilterForm value={filters} languages={allLanguages} onChange={setFilters}
          mode={mode} setMode={setMode} activity={activity} setActivity={setActivity} sort={sort} setSort={setSort} />
        <div className="sticky bottom-0 mt-6 grid grid-cols-[auto_1fr] gap-3 bg-cream px-4 pt-2">
          <Button variant="plain" onClick={resetAll}>Reset</Button>
          <Button onClick={() => setSheet(null)}>Show {list.length} {list.length === 1 ? "Friend" : "Friends"}</Button>
        </div>
      </Sheet>
    </>
  );
}

function FilterForm({ value: f, onChange, languages, mode, setMode, activity, setActivity, sort, setSort }: {
  value: Filters; onChange: (f: Filters) => void; languages: string[];
  mode: Mode; setMode: (m: Mode) => void; activity: ActivityId | null; setActivity: (a: ActivityId | null) => void; sort: Sort; setSort: (s: Sort) => void;
}) {
  const set = (p: Partial<Filters>) => onChange({ ...f, ...p });
  return (
    <>
      <Group header="Sort by">
        <div className="flex flex-wrap gap-2 px-4">
          {SORTS.map((o) => <Chip key={o.v} active={sort === o.v} onClick={() => setSort(o.v)}>{o.l}</Chip>)}
        </div>
      </Group>
      <Group header="Meeting type">
        <div className="px-4">
          <Segmented value={mode} onChange={setMode} options={[{ value: "all", label: "All" }, { value: "in_person", label: "In person" }, { value: "online", label: "Online" }]} />
        </div>
      </Group>
      <Group header="Activity">
        <div className="flex flex-wrap gap-2 px-4">
          {ACTIVITIES.map((a) => {
            const Icon = ACTIVITY_ICON[a.id];
            return (
              <Chip key={a.id} active={activity === a.id} onClick={() => setActivity(activity === a.id ? null : a.id)} icon={<Icon className="h-6 w-6" />}>{a.name}</Chip>
            );
          })}
        </div>
      </Group>
      <Group header="Distance from you">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
          {[null, 5, 10, 25, 50].map((d) => (
            <Chip key={String(d)} active={f.distance === d} onClick={() => set({ distance: d })}>{d ? `${d} mi` : "Any"}</Chip>
          ))}
        </div>
      </Group>
      <Group header="Availability">
        <div className="px-4">
          <Segmented value={f.when} onChange={(when) => set({ when })} options={[{ value: "any", label: "Any day" }, { value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />
        </div>
      </Group>
      <Group header="Hourly rate" footer={`Up to $${f.maxRate}${f.maxRate >= 60 ? "+" : ""} per hour`}>
        <div className="px-4">
          <input type="range" min={10} max={60} step={5} value={f.maxRate} onChange={(e) => set({ maxRate: +e.target.value })}
            className="w-full accent-forest" aria-label="Maximum hourly rate" />
        </div>
      </Group>
      <Group header="Age range" footer="All Friends are verified adults.">
        <div className="flex items-center gap-3 px-4">
          <Stepper label="Min age" value={f.ageMin} min={18} max={f.ageMax} onChange={(ageMin) => set({ ageMin })} />
          <span className="text-charcoal-60">to</span>
          <Stepper label="Max age" value={f.ageMax} min={f.ageMin} max={80} onChange={(ageMax) => set({ ageMax })} />
        </div>
      </Group>
      <Group header="Languages">
        <div className="flex flex-wrap gap-2 px-4">
          {languages.map((l) => (
            <Chip key={l} active={f.languages.includes(l)} onClick={() => set({ languages: f.languages.includes(l) ? f.languages.filter((x) => x !== l) : [...f.languages, l] })}>{l}</Chip>
          ))}
        </div>
      </Group>
      <Group header="Trust">
        <Row label="Verified profiles only" right={<Switch label="Verified only" checked={f.verified} onChange={(verified) => set({ verified })} />} />
        <Row label="Rated 4.8 and up" right={<Switch label="Rated 4.8 and up" checked={f.minRating > 0} onChange={(on) => set({ minRating: on ? 4.8 : 0 })} />} />
      </Group>
    </>
  );
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex flex-1 items-center justify-between rounded-full border border-line p-1" aria-label={label}>
      <button aria-label={`Decrease ${label}`} className={clsx("h-[36px] w-10 rounded-full text-title3", value <= min && "opacity-30")} onClick={() => value > min && onChange(value - 1)}>−</button>
      <span className="text-headline tabular-nums">{value}</span>
      <button aria-label={`Increase ${label}`} className={clsx("h-[36px] w-10 rounded-full text-title3", value >= max && "opacity-30")} onClick={() => value < max && onChange(value + 1)}>+</button>
    </div>
  );
}
