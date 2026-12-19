"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { Button } from "./ui";
import { InAppCheckout, verifyIdentityInApp, type CheckoutSession } from "./in-app-checkout";

async function post(path: string): Promise<{ clientSecret?: string; publishableKey?: string; verified?: boolean; paid?: boolean }> {
  const { data } = await getSupabase()!.auth.getSession();
  const res = await fetch(path, { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
  return body;
}

/** Anyone can become a partner: 1) Stripe ID check (ID + selfie), 2) $39 one-time fee. Both done → Dashboard unlocks. */
export function BecomePartner() {
  const { me, refresh, showToast } = useApp();
  const params = useSearchParams();
  const [busy, setBusy] = useState<"id" | "fee" | null>(null);
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [checking, setChecking] = useState<"id" | "paid" | null>(null);
  const a = me.application;
  const idDone = a?.identity === "verified";
  const step = checking ?? params.get("step");
  const waiting = (step === "id" && a?.identity === "pending") || (step === "paid" && !a?.feePaid);

  // Stripe reports results by webhook, so poll briefly after coming back.
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => { refresh(); }, 3000);
    const stop = setTimeout(() => clearInterval(t), 60000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [waiting, refresh]);

  const go = async (kind: "id" | "fee") => {
    if (!getSupabase()) { showToast("Preview mode: connect Stripe to try this"); return; }
    setBusy(kind);
    try {
      const r = await post(kind === "id" ? "/api/partner/identity" : "/api/partner/fee");
      if (r.clientSecret && r.publishableKey) {
        if (kind === "fee") { setCheckout({ clientSecret: r.clientSecret, publishableKey: r.publishableKey }); setBusy(null); return; }
        // Stripe Identity opens as a modal over fittte; results arrive by webhook.
        const err = await verifyIdentityInApp(r.publishableKey, r.clientSecret);
        if (err) showToast(err); else setChecking("id");
      }
      await refresh();
    } catch (e) { showToast((e as Error).message); }
    setBusy(null);
  };

  const idNote = idDone ? "Verified" : a?.identity === "failed" ? (a.identityError ?? "We couldn't verify your ID.") + " Try again."
    : a?.identity === "pending" ? (waiting ? "Checking your ID…" : "Started. Finish your ID check.") : "Government ID and a quick selfie. Takes about 2 minutes.";

  return (
    <div className="px-4 pb-10">
      <h1 className="text-largetitle font-bold">Become a partner</h1>
      <p className="mt-2 max-w-[560px] text-body text-charcoal-60">Get paid to work out with people. Anyone 18 or older can apply. Verify your ID, pay a one-time $39 fee, then set up your partner profile.</p>
      <ol className="mt-6 flex max-w-[560px] flex-col gap-3">
        <li className="rounded-[20px] border border-line p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-body font-semibold">1. Verify your ID</p><p className={`mt-0.5 text-subhead ${a?.identity === "failed" ? "text-[#D92D20]" : "text-charcoal-60"}`}>{idNote}</p></div>
            {idDone ? <span className="shrink-0 text-subhead font-semibold">✓</span>
              : <Button className="shrink-0" onClick={() => go("id")} disabled={busy !== null || waiting}>{busy === "id" ? "Opening…" : a?.identity === "none" || !a ? "Start" : "Continue"}</Button>}
          </div>
        </li>
        <li className={`rounded-[20px] border border-line p-4 ${idDone ? "" : "opacity-50"}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-body font-semibold">2. Pay the $39 fee</p><p className="mt-0.5 text-subhead text-charcoal-60">{a?.feePaid ? "Paid" : waiting && step === "paid" ? "Confirming payment…" : "One time. No booking fees after that."}</p></div>
            {a?.feePaid ? <span className="shrink-0 text-subhead font-semibold">✓</span>
              : <Button className="shrink-0" onClick={() => go("fee")} disabled={!idDone || busy !== null}>{busy === "fee" ? "Opening…" : "Pay $39"}</Button>}
          </div>
        </li>
      </ol>
      <InAppCheckout session={checkout} title="Partner fee" onClose={() => setCheckout(null)} onComplete={() => { setCheckout(null); setChecking("paid"); void refresh(); }} />
      <p className="mt-4 max-w-[560px] text-footnote text-charcoal-60">Stripe runs the ID check. We only receive whether it passed, never your ID photos. The fee isn&apos;t refundable once your account is approved.</p>
    </div>
  );
}
