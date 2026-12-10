"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, Compass, SlidersHorizontal } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES } from "@/lib/categories";
import { CampaignCard, Cover } from "@/components/campaign-card";
import { dollars } from "@/lib/categories";
import { storyText } from "@/components/rich-editor";
import { Button, Empty, Skeleton } from "@/components/ui";
import { PullToRefresh } from "@/components/motion";
import type { Campaign } from "@/lib/types";
import type { CategoryId } from "@/lib/types";

type Sort = "newest" | "closest" | "least";

export default function Explore() {
  const { campaigns, loading, blocked, refresh } = useApp();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [open, setOpen] = useState(false);
  const filtered = cat !== "all" || sort !== "newest";
  const searching = Boolean(q.trim()) || cat !== "all";

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const r = campaigns.filter((c) =>
      !blocked.includes(c.student.id)
      && (cat === "all" || c.category === cat)
      && (!needle || [c.title, storyText(c.description), c.college, c.student.name, c.student.username ?? ""].join(" ").toLowerCase().includes(needle)));
    const left = (c: typeof r[number]) => c.goalCents - c.raisedCents;
    if (sort === "closest") return [...r].sort((a, b) => b.raisedCents / b.goalCents - a.raisedCents / a.goalCents);
    if (sort === "least") return [...r].sort((a, b) => a.raisedCents / a.goalCents - b.raisedCents / b.goalCents || left(b) - left(a));
    return [...r].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [campaigns, blocked, q, cat, sort]);

  // Browse sections, shown only when not searching or filtering and there are enough campaigns.
  const sections = useMemo(() => {
    if (searching || filtered || list.length < 4) return [];
    const week = Date.now() - 7 * 864e5;
    const almost = list.filter((c) => c.raisedCents / c.goalCents >= 0.75 && c.raisedCents < c.goalCents).slice(0, 8);
    const fresh = list.filter((c) => +new Date(c.createdAt) >= week).slice(0, 8);
    return [
      { title: "Almost there", hint: "75% funded or more", items: almost },
      { title: "New this week", hint: "Started in the last 7 days", items: fresh },
    ].filter((s) => s.items.length >= 2);
  }, [list, searching, filtered]);

  return (
    <PullToRefresh onRefresh={refresh}>
    <div>
      <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
      <div className="px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Donate</h1>
      </div>

      <div className="flex gap-2 px-4 pt-3 lg:w-[520px] lg:pt-0">
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line px-4">
          <Search className="h-6 w-6 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns, colleges, names"
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Search campaigns" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 text-charcoal-60" /></button>}
        </label>
        <button onClick={() => setOpen((o) => !o)} aria-label="Sort and filter" aria-expanded={open}
          className={clsx("relative grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border", filtered ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
          <SlidersHorizontal className="h-6 w-6" />
        </button>
      </div>
      </div>

      {open && (
        <div className="mx-4 mt-2 rounded-[20px] border border-line p-4 lg:ml-auto lg:w-[520px]">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1.5 block text-footnote text-charcoal-60">Sort by</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-[46px] w-full rounded-full border border-line bg-cream px-4 text-body text-forest outline-none">
                <option value="newest">Newest</option>
                <option value="closest">Closest to goal</option>
                <option value="least">Needs the most help</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-footnote text-charcoal-60">Category</span>
              <select value={cat} onChange={(e) => setCat(e.target.value as CategoryId | "all")} className="h-[46px] w-full rounded-full border border-line bg-cream px-4 text-body text-forest outline-none">
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          </div>
          {filtered && <button onClick={() => { setSort("newest"); setCat("all"); }} className="mt-3 text-subhead text-charcoal-60 underline underline-offset-4">Reset filters</button>}
        </div>
      )}

      {searching && !loading && <p className="mt-4 px-4 text-subhead text-charcoal-60">{list.length} {list.length === 1 ? "campaign" : "campaigns"}</p>}

      {loading ? (
        <div className="mt-4 grid gap-[10px] px-4 pb-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3.5 rounded-[20px] border border-line p-4 sm:block">
              <Skeleton className="aspect-square w-[113px] shrink-0 sm:w-full" />
              <div className="flex-1 sm:mt-3"><Skeleton className="h-3 w-20" /><Skeleton className="mt-2 h-4 w-full" /><Skeleton className="mt-2 h-3 w-32" /><Skeleton className="mt-3 h-3 w-24" /></div>
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <Empty icon={<Compass className="h-6 w-6" />}
          title={campaigns.length ? "No campaigns match" : "No campaigns yet"}
          text={campaigns.length ? "Try another category or search." : "When verified students start campaigns, they'll appear here."}
          action={campaigns.length
            ? <Button variant="tinted" onClick={() => { setQ(""); setCat("all"); }}>Clear filters</Button>
            : <Link href="/fundraise"><Button variant="tinted">Start a campaign</Button></Link>} />
      ) : (
        <>
          {sections.map((s) => <Shelf key={s.title} title={s.title} hint={s.hint} items={s.items} />)}
          {sections.length > 0 && <h2 className="mt-7 px-4 text-title3 font-semibold">All campaigns</h2>}
          <div className={clsx("grid gap-[10px] px-4 pb-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", sections.length ? "mt-3" : "mt-4")}>
            {list.map((c) => <CampaignCard key={c.id} c={c} />)}
          </div>
        </>
      )}
    </div>
    </PullToRefresh>
  );
}

/** A horizontal row of small campaign tiles. */
function Shelf({ title, hint, items }: { title: string; hint: string; items: Campaign[] }) {
  return (
    <section className="mt-6">
      <div className="px-4">
        <h2 className="text-title3 font-semibold">{title}</h2>
        <p className="text-footnote text-charcoal-60">{hint}</p>
      </div>
      {/* Desktop: the same cards and columns as All campaigns, one row */}
      <div className="mt-3 hidden gap-[10px] px-4 lg:grid lg:grid-cols-3 xl:grid-cols-4">
        {items.slice(0, 4).map((c, i) => <div key={c.id} className={clsx("min-w-0", i === 3 && "lg:hidden xl:block")}><CampaignCard c={c} /></div>)}
      </div>
      <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-[10px] overflow-x-auto scroll-px-4 px-4 lg:hidden">
        {items.map((c) => (
          <Link key={c.id} href={`/campaign/${c.id}`} className="pressable w-[180px] shrink-0 snap-start rounded-[20px] border border-line p-3">
            <div className="aspect-square overflow-hidden rounded-[14px]"><Cover campaign={c} className="h-full w-full" iconClass="h-8 w-8" /></div>
            <p className="mt-2 line-clamp-2 text-subhead font-semibold">{c.title}</p>
            <p className="mt-1 text-footnote text-charcoal-60"><span className="font-semibold text-money">{dollars(c.raisedCents)}</span> of {dollars(c.goalCents)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
