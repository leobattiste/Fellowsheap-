"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { dollars } from "@/lib/categories";
import { relTime } from "@/lib/format";
import { Avatar, Button, Empty } from "@/components/ui";
import { Cover } from "@/components/campaign-card";
import type { MyDonation } from "@/lib/types";

/** Everything I've given, grouped into the people I've supported and the full donation history. */
export default function Donations() {
  const { loadMyDonations, signedIn, hydrated } = useApp();
  const [list, setList] = useState<MyDonation[] | null>(null);
  useEffect(() => { if (hydrated && signedIn) loadMyDonations().then(setList); }, [hydrated, signedIn, loadMyDonations]);

  const people = useMemo(() => {
    const m = new Map<string, { student: MyDonation["student"]; total: number; count: number }>();
    (list ?? []).forEach((d) => {
      const p = m.get(d.student.id);
      m.set(d.student.id, { student: d.student, total: (p?.total ?? 0) + d.amountCents, count: (p?.count ?? 0) + 1 });
    });
    return [...m.values()];
  }, [list]);
  const total = (list ?? []).reduce((n, d) => n + d.amountCents, 0);

  if (list === null) return <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Donations</h1></div>;

  return (
    <div className="pb-8">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Donations</h1><p className="mt-1 text-body text-charcoal-60">Every donation you&apos;ve made and the students you&apos;ve helped.</p></div>
      {!list.length ? (
        <Empty title="No donations yet" text="When you support a student, your donations and the people you've helped appear here."
          action={<Link href="/explore"><Button variant="tinted">Find campaigns</Button></Link>} />
      ) : (
        <>
          <div className="mx-4 mt-3 flex rounded-[20px] border border-line p-4 text-center">
            <div className="flex-1"><div className="text-title3 font-semibold">{dollars(total)}</div><div className="text-caption text-charcoal-60">given</div></div>
            <div className="flex-1 border-x border-line"><div className="text-title3 font-semibold">{people.length}</div><div className="text-caption text-charcoal-60">{people.length === 1 ? "student" : "students"}</div></div>
            <div className="flex-1"><div className="text-title3 font-semibold">{list.length}</div><div className="text-caption text-charcoal-60">{list.length === 1 ? "donation" : "donations"}</div></div>
          </div>

          <section className="mt-7 px-4">
            <h2 className="mb-2.5 text-title3 font-semibold">People you&apos;ve supported</h2>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
              {people.map(({ student, total: t }) => (
                <Link key={student.id} href={`/u/${student.username ?? student.id}`} className="w-[96px] shrink-0">
                  <Avatar person={student} size={96} />
                  <p className="mt-1.5 flex items-center gap-0.5 truncate text-subhead font-semibold">{student.name.split(" ")[0]}</p>
                  <p className="text-caption text-charcoal-60">{dollars(t)}</p>
                </Link>
              ))}
            </div>
          </section>

          <section className="mt-7 px-4">
            <h2 className="mb-2.5 text-title3 font-semibold">All donations</h2>
            <ul className="grid gap-2.5 lg:grid-cols-2">
              {list.map((d) => (
                <li key={d.id}>
                  <Link href={`/campaign/${d.campaign.id}`} className="flex gap-3 rounded-[20px] border border-line p-4">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[14px]">
                      <Cover campaign={{ id: d.campaign.id, coverUrl: d.campaign.coverUrl, category: d.campaign.category, title: d.campaign.title }} className="h-full w-full" iconClass="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-body font-semibold">{d.campaign.title}</p>
                        <p className="shrink-0 text-body font-semibold">{dollars(d.amountCents)}</p>
                      </div>
                      <p className="truncate text-footnote text-charcoal-60">
                        To {d.student.name} · {relTime(d.createdAt)}{d.anonymous ? " · Anonymous" : ""}{d.tipCents ? ` · ${dollars(d.tipCents)} tip` : ""}{d.test ? " · Test" : ""}
                      </p>
                      {d.message && <p className="mt-1 line-clamp-2 text-subhead">“{d.message}”</p>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
