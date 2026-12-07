"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { HandHelping, School, Wallet, PlusSign, CheckmarkCircle } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Avatar, Button, Empty } from "@/components/ui";
import { dollars } from "@/lib/categories";
import { relTime } from "@/lib/format";
import type { MySupporter } from "@/lib/types";
import { VerifySheet } from "@/components/verify-sheet";
import { CampaignRow, STATUS_LABEL } from "@/components/campaign-card";

export default function FundraisePage() {
  return <Suspense><Fundraise /></Suspense>;
}

function Fundraise() {
  const { signedIn, me, myCampaigns, connectPayouts, refreshPayouts, loading } = useApp();
  const search = useSearchParams();

  useEffect(() => { if (search.get("payouts")) refreshPayouts(); }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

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
  return (
    <>
      <Title />
      <div className="flex flex-col gap-2.5 px-4 pt-3">
        <div className="flex items-center gap-3 rounded-[20px] border border-line p-4">
          <School className="h-6 w-6 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-body">Verified student</p>
            <p className="truncate text-subhead text-charcoal-60">{me.schoolEmail}</p>
          </div>
          <CheckmarkCircle className="h-6 w-6 shrink-0" />
        </div>
        <div className="rounded-[20px] border border-line p-4">
          <div className="flex items-center gap-3">
            <Wallet className="h-6 w-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-body">{payoutsReady ? "Payouts ready" : me.payouts?.connected ? "Finish payout setup" : "Set up payouts"}</p>
              <p className="text-subhead text-charcoal-60">
                {payoutsReady ? "Donations go straight to your bank account through Stripe." : "Connect a bank account through Stripe so you can receive donations. Takes about 5 minutes."}
              </p>
            </div>
          </div>
          {!payoutsReady && <Button variant="tinted" className="mt-3 w-full" onClick={connectPayouts}>{me.payouts?.connected ? "Continue setup" : "Set up payouts"}</Button>}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between px-4">
        <h2 className="text-title3 font-semibold">Your campaigns</h2>
      </div>
      <div className="flex flex-col gap-2.5 px-4 pt-3">
        {myCampaigns.map((c) => (
          <CampaignRow key={c.id} c={c} href={`/campaign/${c.id}`}
            right={<span className="shrink-0 rounded-full border border-line px-3 py-1 text-footnote">{STATUS_LABEL[c.status]}</span>} />
        ))}
        {!myCampaigns.length && <p className="text-subhead text-charcoal-60">You haven&apos;t started a campaign yet.</p>}
        <Link href="/fundraise/edit" className="mt-1"><Button className="w-full"><PlusSign className="h-6 w-6" />Start a campaign</Button></Link>
      </div>

      {myCampaigns.length > 0 && <SupportersSection />}

      <div className="mx-4 mt-6 rounded-[20px] border border-line p-4 text-subhead text-charcoal-60">
        <p className="font-semibold text-charcoal">How it works</p>
        <p className="mt-1">Every campaign is reviewed before it goes live, usually within a day. You can attach private documents, like a rent notice or bill, that only our review team sees. You keep your full donations, minus card processing.</p>
      </div>
    </>
  );
}

function SupportersSection() {
  const { loadMySupporters, myCampaigns } = useApp();
  const [list, setList] = useState<MySupporter[] | null>(null);
  useEffect(() => { loadMySupporters().then(setList); }, [loadMySupporters, myCampaigns.length]);
  if (!list) return null;
  return (
    <section className="mt-7 px-4">
      <h2 className="mb-2.5 text-title3 font-semibold">Supporters{list.length ? ` (${list.reduce((n, s) => n + (s.person ? 1 : s.count), 0)})` : ""}</h2>
      {list.length ? (
        <ul className="flex flex-col gap-2.5">
          {list.map((s) => (
            <li key={s.id} className="rounded-[20px] border border-line p-4">
              <div className="flex items-center gap-3">
                {s.person ? <Avatar person={s.person} size={44} /> : <span className="h-11 w-11 shrink-0 rounded-[22%] border border-line" aria-hidden />}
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
        <School className="h-6 w-6" />
        <h2 className="mt-2 text-title3 font-semibold">Verify you&apos;re a student</h2>
        <p className="mt-1 text-subhead text-charcoal-60">Before starting a campaign, confirm your enrollment with your school email. It takes a minute.</p>
        <Button className="mt-4 w-full" onClick={() => setOpen(true)}>{me.pendingCodeEmail ? "Enter your code" : "Verify school email"}</Button>
      </div>
      <p className="mt-4 px-1 text-footnote text-charcoal-60">Anyone can donate, message and bookmark campaigns without verifying. Verification is only needed to raise money.</p>
      <VerifySheet open={open} onClose={() => setOpen(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
    </div>
  );
}
