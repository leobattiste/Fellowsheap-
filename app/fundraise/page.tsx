"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { HandHelping, PlusSign } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Avatar, Button, Empty } from "@/components/ui";
import { dollars } from "@/lib/categories";
import { relTime } from "@/lib/format";
import type { MySupporter } from "@/lib/types";
import { VerifySheet } from "@/components/verify-sheet";
import { CampaignRow, StatusPill } from "@/components/campaign-card";

export default function FundraisePage() {
  return <Suspense><Fundraise /></Suspense>;
}

function Fundraise() {
  const { signedIn, me, myCampaigns, refreshPayouts, loading } = useApp();
  const search = useSearchParams();

  useEffect(() => { if (search.get("payouts")) refreshPayouts(); }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  // What's new since this browser last opened Fundraise.
  const [since, setSince] = useState<{ cents: number; supporters: number } | null>(null);
  useEffect(() => {
    if (loading || !myCampaigns.length) return;
    try {
      const key = "fs:fundraise:seen";
      const prev = JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, [number, number]>;
      let cents = 0, supporters = 0; const next: Record<string, [number, number]> = {};
      for (const c of myCampaigns) {
        next[c.id] = [c.raisedCents, c.supporters];
        if (prev[c.id]) { cents += Math.max(0, c.raisedCents - prev[c.id][0]); supporters += Math.max(0, c.supporters - prev[c.id][1]); }
      }
      localStorage.setItem(key, JSON.stringify(next));
      if (cents > 0) setSince({ cents, supporters });
    } catch {}
  }, [loading, myCampaigns.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!signedIn) {
    return (
      <>
        <Title />
        <Empty icon={<HandHelping className="h-6 w-6" />} title="Raise money for essentials"
          text="College students can start a campaign for groceries, rent, books and other everyday needs. Sign in to get started."
          action={<Link href="/sign-in"><Button variant="tinted">Sign in</Button></Link>} />
      </>
    );
  }
  if (loading) return <Title />;
  if (!me.student) return <><Title /><VerifyStudent /></>;

  const payoutsReady = Boolean(me.payouts?.enabled);
  const drafts = myCampaigns.filter((c) => c.status === "draft" || c.status === "pending" || c.status === "rejected");
  const others = myCampaigns.filter((c) => c.status === "active" || c.status === "closed");
  const row = (c: (typeof myCampaigns)[number], href: string) => (
    <CampaignRow key={c.id} c={c} href={href}
      right={<StatusPill status={c.status} />} />
  );
  const sinceCard = since ? (
    <div className="rounded-[20px] border border-money p-4">
      <p className="text-body"><span className="font-semibold text-money">+{dollars(since.cents)}</span> since your last visit{since.supporters > 0 ? ` from ${since.supporters} ${since.supporters === 1 ? "supporter" : "supporters"}` : ""}.</p>
      <p className="mt-1 text-subhead text-charcoal-60">Post an update to thank them and share your progress.</p>
    </div>
  ) : others.some((c) => c.status === "active") ? (
    <p className="text-subhead text-charcoal-60">Tip: campaigns that post an update every week or so raise more. Open a live campaign to post one.</p>
  ) : null;
  const money = (
    <div className="rounded-[20px] border border-line p-4">
      <h2 className="text-title3 font-semibold">Your money</h2>
      <p className="mt-1 text-subhead text-charcoal-60">{payoutsReady
        ? "View your balance, withdraw available funds and manage your bank account."
        : "Set up your Stripe account to accept donations and receive money in your bank account."}</p>
      <Link href="/fundraise/payouts" className="mt-3 flex h-[46px] items-center justify-center rounded-full border border-line px-5 text-body text-forest">{me.payouts?.connected ? "Manage payouts" : "Set up payouts"}</Link>
    </div>
  );
  return (
    <>
      <Title />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-10">
        <div className="min-w-0">
          <div className="flex flex-col gap-2.5 px-4 pt-3">
            <Link href="/fundraise/edit" className="lg:w-fit"><Button className="w-full lg:px-8"><PlusSign className="h-6 w-6" />Start a campaign</Button></Link>
            {sinceCard && <div className="lg:hidden">{sinceCard}</div>}
          </div>

          {myCampaigns.length === 0 && (
            <section className="mt-7 px-4" aria-label="What happens next">
              <h2 className="mb-2.5 text-title3 font-semibold">What happens next</h2>
              <ol className="grid gap-2.5 md:grid-cols-3">
                {[
                  ["Write it", "Say what you need, what it costs and add a photo. Your draft saves as you go."],
                  ["We review it", "Our team checks every campaign, usually within a day."],
                  ["It goes live", "Share the link. Donations go to your bank through Stripe."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-3 rounded-[20px] border border-line p-4">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-forest text-footnote font-semibold">{i + 1}</span>
                    <div><p className="text-body font-semibold">{t}</p><p className="mt-0.5 text-subhead text-charcoal-60">{d}</p></div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {drafts.length > 0 && (
            <section className="mt-4 px-4 lg:mt-7">
              <h2 className="mb-2.5 text-title3 font-semibold">In progress</h2>
              <div className="flex flex-col gap-2.5">{drafts.map((c) => row(c, `/fundraise/edit?id=${c.id}`))}</div>
            </section>
          )}

          <div className="px-4 pt-7 lg:hidden">{money}</div>

          {others.length > 0 && (
            <section className="mt-7 px-4">
              <h2 className="mb-2.5 text-title3 font-semibold">Published</h2>
              <div className="flex flex-col gap-2.5">{others.map((c) => row(c, `/campaign/${c.id}`))}</div>
            </section>
          )}

          {others.length > 0 && <div className="lg:hidden"><SupportersSection /></div>}
        </div>

        {/* Desktop summary column */}
        <aside className="hidden flex-col gap-2.5 px-4 pt-3 lg:sticky lg:top-6 lg:flex" aria-label="Summary">
          {sinceCard}
          {money}
          {others.length > 0 && <div className="-mx-4"><SupportersSection compact /></div>}
        </aside>
      </div>
    </>
  );
}

function SupportersSection({ compact = false }: { compact?: boolean }) {
  const { loadMySupporters, myCampaigns } = useApp();
  const [list, setList] = useState<MySupporter[] | null>(null);
  useEffect(() => { loadMySupporters().then(setList); }, [loadMySupporters, myCampaigns.length]);
  if (!list) return null;
  return (
    <section className={compact ? "mt-5 px-4" : "mt-7 px-4"}>
      <h2 className="mb-2.5 text-title3 font-semibold">Supporters{list.length ? ` (${list.reduce((n, s) => n + (s.person ? 1 : s.count), 0)})` : ""}</h2>
      {list.length ? (
        <ul className="flex flex-col gap-2.5">
          {(compact ? list.slice(0, 5) : list).map((s) => (
            <li key={s.id} className="rounded-[20px] border border-line p-4">
              <div className="flex items-center gap-3">
                {s.person ? <Avatar person={s.person} size={44} /> : <Avatar person={{ id: s.id, name: "Anonymous" }} size={44} />}
                <div className="min-w-0 flex-1">
                  {s.person
                    ? <Link href={`/u/${s.person.username ?? s.person.id}`} className="block truncate text-body font-semibold">{s.person.name}</Link>
                    : <p className="text-body font-semibold">Anonymous supporters</p>}
                  <p className="text-footnote text-charcoal-60">{s.count} {s.count === 1 ? "donation" : "donations"} · {relTime(s.lastAt)}</p>
                </div>
                <p className="text-body font-semibold">{dollars(s.totalCents)}</p>
              </div>
              {s.lastMessage && <p className="mt-2 text-subhead">“{s.lastMessage}”</p>}
            </li>
          ))}
        </ul>
      ) : <p className="text-subhead text-charcoal-60">No donations yet. Share your campaign to get started.</p>}
      <p className="mt-2 text-footnote text-charcoal-60">You can thank supporters with a campaign update. You never have to message anyone back.</p>
    </section>
  );
}

function Title() {
  return <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Fundraise</h1></div>;
}

function VerifyStudent() {
  const { me } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <div className="px-4 pt-3">
      <div className="rounded-[20px] border border-line p-4">
        <h2 className="text-title3 font-semibold">Verify you&apos;re a student</h2>
        <p className="mt-1 text-subhead text-charcoal-60">All students verify their school email before submitting a campaign. It takes a minute.</p>
        <Button className="mt-4 w-full" onClick={() => setOpen(true)}>{me.pendingCodeEmail ? "Enter your code" : "Verify school email"}</Button>
      </div>
      <p className="mt-4 px-1 text-footnote text-charcoal-60">Anyone can donate, message and bookmark campaigns without verifying. Verification is only needed to raise money.</p>
      <VerifySheet open={open} onClose={() => setOpen(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
    </div>
  );
}
