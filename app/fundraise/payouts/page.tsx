"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { Button, NavBar, Skeleton } from "@/components/ui";
import type { PayoutSummary } from "@/lib/types";

const StripePayouts = dynamic(() => import("@/components/stripe-payouts").then((m) => m.StripePayouts), { ssr: false });
const formatMoney = (cents: number, currency = "usd") => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
const date = (seconds: number) => new Date(seconds * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const payoutStatus: Record<string, string> = { pending: "Pending", in_transit: "On its way", paid: "Paid out", failed: "Failed", canceled: "Canceled" };
const accountStatus: Record<PayoutSummary["status"], string> = { not_connected: "Set up payouts", restricted: "Action needed", pending: "Verification in progress", ready: "Payouts enabled" };

const PREVIEW: PayoutSummary = {
  configured: false, connected: true, livemode: false, chargesEnabled: false, payoutsEnabled: false,
  requirementsDue: false, status: "ready", currency: "usd", balance: { availableCents: 8412, pendingCents: 2500 },
  payoutSchedule: { interval: "manual" }, bank: { bankName: "Example bank", last4: "0000" },
  payouts: [{ id: "preview-payout", amountCents: 4000, currency: "usd", status: "paid", arrivalDate: 1796688000, createdAt: 1796428800 }],
};

export default function PayoutsPage() {
  const { mode, session, me, hydrated, loading, signedIn, connectPayouts } = useApp();
  const router = useRouter();
  const [summary, setSummary] = useState<PayoutSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [opening, setOpening] = useState(false);
  const [settingUp, setSettingUp] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [expiredLink, setExpiredLink] = useState<"setup" | "dashboard" | null>(null);
  const preview = mode === "preview";
  const accessToken = session?.access_token;

  useEffect(() => {
    if (hydrated && !loading && !signedIn) router.replace("/sign-in?next=%2Ffundraise%2Fpayouts");
  }, [hydrated, loading, signedIn, router]);
  useEffect(() => {
    if (!hydrated || preview) return;
    const params = new URLSearchParams(window.location.search);
    setExpiredLink(params.get("payouts") === "refresh" ? "setup" : params.get("dashboard") === "refresh" ? "dashboard" : null);
  }, [hydrated, preview]);

  const refresh = useCallback(async () => {
    if (preview) { setSummary(PREVIEW); return; }
    if (!accessToken || !me.student) return;
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/payouts", { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "We couldn't load your payout details. Please try again.");
      setSummary(body as PayoutSummary);
    } catch (e) { setError(e instanceof Error ? e.message : "We couldn't load your payout details."); }
    finally { setRefreshing(false); }
  }, [preview, accessToken, me.student]);

  useEffect(() => { if (hydrated && !loading && signedIn) void refresh(); }, [hydrated, loading, signedIn, refresh]);
  useEffect(() => {
    if (preview || !hydrated || loading || !signedIn) return;
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [preview, hydrated, loading, signedIn, refresh]);

  const dashboard = async () => {
    if (!accessToken || preview) return;
    setOpening(true);
    setDashboardError(null);
    try {
      const res = await fetch("/api/stripe/dashboard", { method: "POST", headers: { Authorization: `Bearer ${accessToken}` } });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || typeof body.url !== "string") throw new Error(body.error ?? "We couldn't open your Stripe dashboard. Please try again.");
      window.location.assign(body.url);
    } catch (e) { setDashboardError(e instanceof Error ? e.message : "We couldn't open your Stripe dashboard."); }
    finally { setOpening(false); }
  };
  const setup = async () => {
    setSettingUp(true);
    try { await connectPayouts(); }
    finally { setSettingUp(false); }
  };

  if (!hydrated || loading || !signedIn) return <><NavBar title="Payouts" back="/fundraise" /><div className="px-4 pt-3"><PayoutSkeleton /></div></>;
  if (!preview && !me.student) return <><NavBar title="Payouts" back="/fundraise" /><div className="px-4"><p className="text-body text-charcoal-60">Verify your school email before setting up payouts.</p><Link href="/fundraise" className="mt-4 inline-block text-body underline underline-offset-4">Go to student verification</Link></div></>;

  return (
    <>
      <NavBar title="Payouts" back="/fundraise" />
      <div className="px-4 pb-8 pt-3">
        {preview && <p className="mb-4 rounded-[20px] border border-line p-4 text-subhead"><strong>Fictional preview.</strong> These balances and bank details are examples. No money can be withdrawn.</p>}
        {expiredLink && <section className="mb-4 rounded-[20px] border border-line p-4"><h2 className="text-headline font-semibold">Your Stripe link expired</h2><p className="mt-1 text-subhead text-charcoal-60">Open a new secure link to continue where you left off.</p>{expiredLink === "dashboard"
          ? <Button className="mt-3 w-full" disabled={opening} onClick={() => void dashboard()}>{opening ? "Opening…" : "Open Stripe dashboard"}</Button>
          : <Button className="mt-3 w-full" disabled={settingUp} onClick={() => void setup()}>{settingUp ? "Opening Stripe…" : "Continue setup with Stripe"}</Button>}{dashboardError && expiredLink === "dashboard" && <p className="mt-2 text-subhead" role="alert">{dashboardError}</p>}</section>}
        {error && <div className="mb-4 rounded-[20px] border border-line p-4" role="alert"><p className="text-subhead">{error}</p><Button variant="tinted" className="mt-3 w-full" disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Refreshing…" : "Retry"}</Button></div>}
        {!summary && !error && <PayoutSkeleton />}
        {summary && (
          <>
            {!preview && summary.configured && summary.livemode === false && <p className="mb-4 rounded-[20px] border border-line p-4 text-subhead"><strong>Stripe sandbox.</strong> These are test funds. No real money is charged or paid out.</p>}
            {!preview && !summary.configured ? (
              <div className="rounded-[20px] border border-line p-4"><h2 className="text-title3 font-semibold">Payouts aren't available yet</h2><p className="mt-2 text-subhead text-charcoal-60">Please check back later. Your campaign can still be reviewed.</p></div>
            ) : !summary.connected && !preview ? (
              <div className="rounded-[20px] border border-line p-4"><h2 className="text-title3 font-semibold">Set up your bank payouts</h2><p className="mt-2 text-subhead text-charcoal-60">Stripe will ask for your identity and bank details so you can accept donations and receive funds.</p><Button className="mt-4 w-full" disabled={settingUp} onClick={() => void setup()}>{settingUp ? "Opening Stripe…" : "Set up payouts with Stripe"}</Button></div>
            ) : (
              <>
                <section className="rounded-[20px] border border-line p-4">
                  <h2 className="text-title3 font-semibold">{preview ? "Example balance" : accountStatus[summary.status]}</h2>
                  {!preview && !summary.payoutsEnabled && <p className="mt-2 text-subhead text-charcoal-60">{summary.requirementsDue ? "Stripe needs more information before you can receive bank payouts. Complete the steps below." : "Stripe is reviewing your account. Bank payouts will be available when verification is complete."}</p>}
                  <dl className="mt-4 flex flex-col gap-4">
                    <div><dt className="text-subhead text-charcoal-60">Available balance</dt><dd className="mt-1 text-title1 font-bold tabular-nums text-money">{formatMoney(summary.balance.availableCents, summary.currency)}</dd></div>
                    <div><dt className="text-subhead text-charcoal-60">Pending settlement</dt><dd className="mt-1 text-title3 font-semibold tabular-nums">{formatMoney(summary.balance.pendingCents, summary.currency)}</dd></div>
                  </dl>
                  <p className="mt-4 text-footnote text-charcoal-60">Pending funds are still settling and can't be withdrawn yet. Your Stripe balance reflects processing fees and adjustments; it can differ from campaign totals. You don't need to reach your campaign goal to receive funds.</p>
                  {summary.bank && <p className="mt-3 text-subhead">Bank: {summary.bank.bankName || "Bank account"} ···· {summary.bank.last4}</p>}
                  <p className="mt-2 text-subhead text-charcoal-60">{summary.payoutSchedule.interval === "manual" ? "Payout schedule: manual. Withdraw available funds using the tools below." : `Payout schedule: ${summary.payoutSchedule.interval}. Available funds are paid out on your Stripe schedule.`}</p>
                </section>

                {preview ? <p className="mt-4 text-subhead text-charcoal-60">In the live app, Stripe's secure tools let you withdraw available funds, choose a payout schedule and manage your bank account.</p> : accessToken && <StripePayouts accessToken={accessToken} />}

                <section className="mt-7">
                  <h2 className="text-title3 font-semibold">Recent bank payouts</h2>
                  {summary.payouts.length ? <ul className="mt-3 flex flex-col gap-2.5">{summary.payouts.map((p) => (
                    <li key={p.id} className="rounded-[20px] border border-line p-4">
                      <div className="flex justify-between gap-3"><span className="text-body font-semibold tabular-nums">{formatMoney(p.amountCents, p.currency)}</span><span className="text-subhead">{payoutStatus[p.status] ?? p.status}</span></div>
                      <p className="mt-1 text-footnote text-charcoal-60">{(p.status === "in_transit" || p.status === "pending") && p.arrivalDate ? `Estimated arrival ${date(p.arrivalDate)}` : `Created ${date(p.createdAt)}`}</p>
                    </li>
                  ))}</ul> : <p className="mt-2 text-subhead text-charcoal-60">No bank payouts yet. Once funds are available, use the payout tools to send them to your bank.</p>}
                  <p className="mt-3 text-footnote text-charcoal-60">A payout marked “On its way” is still traveling to your bank. Arrival estimates can change.</p>
                </section>

                {!preview && <section className="mt-7 rounded-[20px] border border-line p-4"><h2 className="text-headline font-semibold">Prefer the Stripe dashboard?</h2><p className="mt-1 text-subhead text-charcoal-60">Manage payouts and bank details in Stripe if the tools above don't load.</p>{dashboardError && <p className="mt-2 text-subhead" role="alert">{dashboardError}</p>}<Button className="mt-3 w-full" variant="tinted" disabled={opening} onClick={() => void dashboard()}>{opening ? "Opening…" : "Open Stripe dashboard"}</Button></section>}
              </>
            )}
            {!preview && <Button className="mt-5 w-full" variant="tinted" disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Refreshing…" : "Refresh payout details"}</Button>}
          </>
        )}
      </div>
    </>
  );
}

function PayoutSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading payout details">
      <div className="rounded-[20px] border border-line p-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-5 h-4 w-32" />
        <Skeleton className="mt-2 h-9 w-36" />
        <Skeleton className="mt-5 h-4 w-32" />
        <Skeleton className="mt-2 h-6 w-24" />
        <Skeleton className="mt-5 h-12 w-full" />
      </div>
      <Skeleton className="mt-7 h-6 w-48" />
      <Skeleton className="mt-3 h-[88px] w-full rounded-[20px]" />
    </div>
  );
}
