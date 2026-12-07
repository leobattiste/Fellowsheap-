"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "@/components/hi";
import { useApp } from "@/lib/store";
import { relTime } from "@/lib/format";
import { Avatar, Button, Empty, Verified } from "@/components/ui";
import type { Giver } from "@/lib/types";

/** People who give: supporters who donated under their name. Amounts are never shown. */
export default function Supporters() {
  const { loadSupporters, following, setFollow, me, signedIn, hydrated } = useApp();
  const [list, setList] = useState<Giver[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (hydrated) loadSupporters().then(setList); }, [hydrated, loadSupporters]);
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return (list ?? []).filter((p) => !n || `${p.name} ${p.username ?? ""}`.toLowerCase().includes(n));
  }, [list, q]);

  return (
    <>
      <div className="px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Supporters</h1>
      </div>
      <div className="px-4 pt-3">
        <label className="flex h-[46px] items-center gap-2.5 rounded-full border border-line px-4">
          <Search className="h-6 w-6 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search supporters" aria-label="Search supporters"
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 text-charcoal-60" /></button>}
        </label>
      </div>
      {q.trim() && list && <p className="mt-4 px-4 text-subhead text-charcoal-60">{shown.length} {shown.length === 1 ? "person" : "people"}</p>}
      {list === null ? null : shown.length ? (
        <ul className="flex flex-col gap-2.5 px-4 pt-4">
          {shown.map((p) => {
            const on = following.includes(p.id);
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-[20px] border border-line p-4">
                <Link href={`/u/${p.username ?? p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar person={p} size={46} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate text-body font-semibold">{p.name}{p.verified && <Verified className="h-[18px] w-[18px] text-forest" />}</p>
                    <p className="truncate text-footnote text-charcoal-60">Supported {p.campaignsSupported} {p.campaignsSupported === 1 ? "student" : "students"} · {relTime(p.lastGave)}</p>
                  </div>
                </Link>
                {signedIn && p.id !== me.id && (
                  <Button variant={on ? "tinted" : "filled"} onClick={() => setFollow(p.id, !on)}>{on ? "Following" : "Follow"}</Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title={q ? "No one matches" : "No supporters yet"} text={q ? "Try another name." : "People who donate under their name appear here. Be one of the first."}
          action={!q ? <Link href="/explore"><Button variant="tinted">Explore campaigns</Button></Link> : undefined} />
      )}
    </>
  );
}
