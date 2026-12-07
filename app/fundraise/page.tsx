"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { HandHelping, School, Wallet, PlusSign, CheckmarkCircle } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Button, Empty } from "@/components/ui";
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

      <div className="mx-4 mt-6 rounded-[20px] border border-line p-4 text-subhead text-charcoal-60">
        <p className="font-semibold text-charcoal">How it works</p>
        <p className="mt-1">Every campaign is reviewed before it goes live, usually within a day. You can attach private documents, like a rent notice or bill, that only our review team sees. You keep your full donations, minus card processing.</p>
      </div>
    </>
  );
}

function Title() {
  return <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Fundraise</h1></div>;
}

function VerifyStudent() {
  const { me, requestSchoolCode, verifySchoolCode } = useApp();
  const [email, setEmail] = useState(me.pendingCodeEmail ?? (/\.edu$/i.test(me.email) ? me.email : ""));
  const [sentTo, setSentTo] = useState<string | null>(me.pendingCodeEmail);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true); setError(null);
    const err = await requestSchoolCode(email);
    setBusy(false);
    if (err) setError(err); else setSentTo(email.trim().toLowerCase());
  };
  const check = async () => {
    setBusy(true);
    await verifySchoolCode(code);
    setBusy(false);
  };

  return (
    <div className="px-4 pt-3">
      <div className="rounded-[20px] border border-line p-4">
        <School className="h-6 w-6" />
        <h2 className="mt-2 text-title3 font-semibold">Verify you&apos;re a student</h2>
        <p className="mt-1 text-subhead text-charcoal-60">
          Before starting a campaign, confirm your enrollment with your school email. We email a 6-digit code and a link to your address ending in .edu. Use either one. Your school email stays private.
        </p>

        {!sentTo ? (
          <>
            <label className="mt-4 flex h-[46px] items-center rounded-full border border-line px-4">
              <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu"
                className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="School email" />
            </label>
            {error && <p className="mt-2 text-footnote text-[#D92D20]" role="alert">{error}</p>}
            <Button className="mt-3 w-full" onClick={send} disabled={busy || !email.includes("@")}>{busy ? "Sending…" : "Send code"}</Button>
          </>
        ) : (
          <>
            <p className="mt-4 text-subhead">We sent a code to <span className="font-semibold">{sentTo}</span>. Enter the code below or tap the link in the email. It expires in 15 minutes.</p>
            <label className="mt-3 flex h-[46px] items-center rounded-full border border-line px-4">
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code"
                className="min-w-0 flex-1 bg-transparent text-body tracking-[.3em] outline-none placeholder:tracking-normal placeholder:text-charcoal-60" aria-label="Verification code" />
            </label>
            <Button className="mt-3 w-full" onClick={check} disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Verify"}</Button>
            <div className="mt-2 flex justify-between">
              <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={() => { setSentTo(null); setCode(""); }}>Use a different email</button>
              <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={send} disabled={busy}>Resend code</button>
            </div>
          </>
        )}
      </div>
      <p className="mt-4 px-1 text-footnote text-charcoal-60">Anyone can donate, message and bookmark campaigns without verifying. Verification is only needed to raise money.</p>
    </div>
  );
}
