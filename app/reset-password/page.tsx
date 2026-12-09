"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import { authFeedback, checkPasswordSession, savePassword } from "@/lib/password-recovery";
import { NavBar, Button, Skeleton } from "@/components/ui";

export default function ResetPassword() {
  const router = useRouter();
  const { showToast, finishOnboarding } = useApp();
  const [pw, setPw] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"checking" | "ready" | "missing" | "sent">("checking");
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    let canceled = false;
    const sb = getSupabase();
    if (!sb) { setPhase("missing"); setError("Password reset isn't available in preview."); return; }
    setPhase("checking");
    checkPasswordSession(sb.auth).then((result) => {
      if (canceled) return;
      setPhase(result.ready ? "ready" : "missing"); setError(result.message);
      if (!result.ready) {
        const url = new URL(window.location.href);
        for (const key of ["code", "error", "error_code", "error_description"]) url.searchParams.delete(key);
        url.hash = "";
        window.history.replaceState(window.history.state, "", url.toString());
      }
    }).catch(() => { if (!canceled) { setPhase("missing"); setError("We couldn't verify your reset session. Check your connection and try again."); } });
    return () => { canceled = true; };
  }, [attempt]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setInterval(() => setCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown > 0]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || phase !== "ready" || pw.length < 8) return;
    const sb = getSupabase(); if (!sb) return;
    setBusy(true); setError(null);
    try {
      const result = await savePassword(sb.auth, pw);
      if (!result.saved) { setError(result.message); if (result.sessionMissing) setPhase("missing"); return; }
      setPw(""); finishOnboarding(); showToast("Password updated"); router.replace("/explore");
    } catch { setError("We couldn't save your password. Check your connection and try again."); }
    finally { setBusy(false); }
  };
  const request = async (event: React.FormEvent) => {
    event.preventDefault(); if (busy || cooldown || !/^\S+@\S+\.\S+$/.test(email.trim())) return;
    const sb = getSupabase(); if (!sb) return setError("Password reset isn't available in preview.");
    setBusy(true); setError(null);
    try {
      const { error: failure } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/reset-password` });
      if (failure) { setError(authFeedback(failure)); if (failure.status === 429) setCooldown(60); return; }
      setCooldown(60); setPhase("sent");
    } catch { setError("We couldn't send your reset link. Check your connection and try again."); }
    finally { setBusy(false); }
  };
  return <>
    <NavBar title={phase === "ready" ? "New password" : "Reset password"} />
    <div className="px-4 pt-4">
      {phase === "checking" ? <div role="status" aria-label="Checking reset link"><Skeleton className="h-6 w-2/3" /><Skeleton className="mt-4 h-[46px] w-full" /></div> : phase === "ready" ?
        <form onSubmit={save}><label className="block text-body font-semibold">New password<input type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} className="mt-2 h-[46px] w-full rounded-full border border-line px-4 text-body font-normal" /></label><p className="mt-2 text-footnote text-charcoal-60">Use at least 8 characters.</p><Button type="submit" className="mt-5 w-full" disabled={pw.length < 8 || busy}>{busy ? "Saving…" : "Save password"}</Button></form> : phase === "sent" ?
        <div><h2 className="text-title3 font-semibold">Check your email</h2><p className="mt-2 text-body text-charcoal-60">If an account exists for this email, you'll receive a reset link. Open the latest email in this same browser, on this site.</p><Button className="mt-5 w-full" variant="tinted" disabled={cooldown > 0} onClick={() => setPhase("missing")}>{cooldown ? `Request another link in ${cooldown}s` : "Request another link"}</Button></div> :
        <form onSubmit={request}><p className="text-body text-charcoal-60">Request a fresh link to set your password.</p><label className="mt-4 block text-body font-semibold">Email address<input type="email" autoComplete="email" autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 h-[46px] w-full rounded-full border border-line px-4 text-body font-normal" /></label><Button type="submit" className="mt-5 w-full" disabled={busy || cooldown > 0 || !/^\S+@\S+\.\S+$/.test(email.trim())}>{busy ? "Sending…" : cooldown ? `Try again in ${cooldown}s` : "Send reset link"}</Button><button type="button" onClick={() => setAttempt((n) => n + 1)} className="mt-4 text-body underline underline-offset-4">Check session again</button></form>}
      {error && <p className="mt-4 text-subhead text-[#D92D20]" role="alert">{error}</p>}
      <Link className="mt-6 inline-block text-body underline underline-offset-4" href="/sign-in">Back to sign in</Link>
    </div>
  </>;
}
