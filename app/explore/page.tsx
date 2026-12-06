"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, Compass } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES } from "@/lib/categories";
import { CampaignCard } from "@/components/campaign-card";
import { Button, Empty } from "@/components/ui";
import type { CategoryId } from "@/lib/types";

type Sort = "newest" | "closest" | "least";

export default function Explore() {
  const { campaigns, loading, blocked } = useApp();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<Sort>("newest");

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
        <p className="mt-1 text-subhead text-charcoal-60">College students raising money for everyday essentials.</p>
      </div>

      <div className="px-4 pt-3">
        <label className="flex h-[46px] min-w-0 items-center gap-2.5 rounded-full border border-line px-4">
          <Search className="h-6 w-6 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns, colleges, names"
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Search campaigns" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 rounded-full border border-line p-0.5 text-charcoal-60" /></button>}
        </label>
      </div>

      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Categories">
        {[{ id: "all" as const, short: "All" }, ...CATEGORIES].map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
            className={clsx("h-[46px] shrink-0 rounded-full border px-4 text-body", cat === c.id ? "border-forest bg-forest text-cream" : "border-line text-charcoal")}>
            {c.short}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between px-4">
        <p className="text-subhead text-charcoal-60">{loading ? "Loading…" : `${list.length} ${list.length === 1 ? "campaign" : "campaigns"}`}</p>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort campaigns"
          className="h-[46px] rounded-full border border-line bg-cream px-4 text-body text-forest outline-none">
          <option value="newest">Newest</option>
          <option value="closest">Closest to goal</option>
          <option value="least">Needs the most help</option>
        </select>
      </div>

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
    </div>
  );
}
