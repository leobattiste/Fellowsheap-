"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, Compass, SlidersHorizontal } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES } from "@/lib/categories";
import { CampaignCard } from "@/components/campaign-card";
import { Button, Empty, Sheet } from "@/components/ui";
import type { CategoryId } from "@/lib/types";

type Sort = "newest" | "closest" | "least";

export default function Explore() {
  const { campaigns, loading, blocked } = useApp();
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
      && (!needle || [c.title, c.description, c.college, c.student.name, c.student.username ?? ""].join(" ").toLowerCase().includes(needle)));
    const left = (c: typeof r[number]) => c.goalCents - c.raisedCents;
    if (sort === "closest") return [...r].sort((a, b) => b.raisedCents / b.goalCents - a.raisedCents / a.goalCents);
    if (sort === "least") return [...r].sort((a, b) => a.raisedCents / a.goalCents - b.raisedCents / b.goalCents || left(b) - left(a));
    return [...r].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [campaigns, blocked, q, cat, sort]);

  return (
    <div>
      <div className="px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Explore</h1>
      </div>

      <div className="flex gap-2 px-4 pt-3">
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line px-4">
          <Search className="h-6 w-6 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns, colleges, names"
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Search campaigns" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 text-charcoal-60" /></button>}
        </label>
        <button onClick={() => setOpen(true)} aria-label="Sort and filter"
          className={clsx("relative grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border", filtered ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
          <SlidersHorizontal className="h-6 w-6" />
        </button>
      </div>

      {searching && !loading && <p className="mt-4 px-4 text-subhead text-charcoal-60">{list.length} {list.length === 1 ? "campaign" : "campaigns"}</p>}

      {!loading && list.length === 0 ? (
        <Empty icon={<Compass className="h-6 w-6" />}
          title={campaigns.length ? "No campaigns match" : "No campaigns yet"}
          text={campaigns.length ? "Try another category or search." : "When verified students start campaigns, they'll appear here."}
          action={campaigns.length
            ? <Button variant="tinted" onClick={() => { setQ(""); setCat("all"); }}>Clear filters</Button>
            : <Link href="/fundraise"><Button variant="tinted">Start a campaign</Button></Link>} />
      ) : (
        <div className="mt-4 flex flex-col gap-7 px-4 pb-6">
          {list.map((c) => <CampaignCard key={c.id} c={c} />)}
        </div>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Sort and filter" detent="large">
        <div className="flex flex-col gap-6 px-4 pb-[calc(20px+var(--safe-bottom))] pt-2">
          <section>
            <h3 className="mb-2.5 text-headline font-semibold">Sort by</h3>
            <div className="flex flex-wrap gap-2">
              {([["newest", "Newest"], ["closest", "Closest to goal"], ["least", "Needs the most help"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setSort(v)} aria-pressed={sort === v}
                  className={clsx("h-[46px] rounded-full border px-4 text-body", sort === v ? "border-forest bg-forest text-cream" : "border-line text-forest")}>{l}</button>
              ))}
            </div>
          </section>
          <section>
            <h3 className="mb-2.5 text-headline font-semibold">Category</h3>
            <div className="flex flex-wrap gap-2">
              {[{ id: "all" as const, name: "All" }, ...CATEGORIES].map((c) => (
                <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
                  className={clsx("h-[46px] rounded-full border px-4 text-body", cat === c.id ? "border-forest bg-forest text-cream" : "border-line text-forest")}>{c.name}</button>
              ))}
            </div>
          </section>
          <div className="flex gap-2">
            <Button variant="tinted" className="flex-1" onClick={() => { setSort("newest"); setCat("all"); }}>Reset</Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>Show {list.length}</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
