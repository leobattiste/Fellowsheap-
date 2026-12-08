"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, Compass, SlidersHorizontal } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES } from "@/lib/categories";
import { CampaignCard } from "@/components/campaign-card";
import { storyText } from "@/components/rich-editor";
import { Button, Empty } from "@/components/ui";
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
      && (!needle || [c.title, storyText(c.description), c.college, c.student.name, c.student.username ?? ""].join(" ").toLowerCase().includes(needle)));
    const left = (c: typeof r[number]) => c.goalCents - c.raisedCents;
    if (sort === "closest") return [...r].sort((a, b) => b.raisedCents / b.goalCents - a.raisedCents / a.goalCents);
    if (sort === "least") return [...r].sort((a, b) => a.raisedCents / a.goalCents - b.raisedCents / b.goalCents || left(b) - left(a));
    return [...r].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [campaigns, blocked, q, cat, sort]);

  return (
    <div>
      <div className="px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Donate</h1>
      </div>

      <div className="flex gap-2 px-4 pt-3">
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

      {open && (
        <div className="mx-4 mt-2 rounded-[20px] border border-line p-4">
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

      {!loading && list.length === 0 ? (
        <Empty icon={<Compass className="h-6 w-6" />}
          title={campaigns.length ? "No campaigns match" : "No campaigns yet"}
          text={campaigns.length ? "Try another category or search." : "When verified students start campaigns, they'll appear here."}
          action={campaigns.length
            ? <Button variant="tinted" onClick={() => { setQ(""); setCat("all"); }}>Clear filters</Button>
            : <Link href="/fundraise"><Button variant="tinted">Start a campaign</Button></Link>} />
      ) : (
        <div className="mt-4 flex flex-col gap-[10px] px-4 pb-6">
          {list.map((c) => <CampaignCard key={c.id} c={c} />)}
        </div>
      )}
    </div>
  );
}
