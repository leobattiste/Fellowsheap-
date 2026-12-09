"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, NavBar, Skeleton } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import { confirmEmailLink, invalidEmailLink, readEmailLink } from "@/lib/email-confirmation";

export default function ConfirmEmail() {
  const { finishOnboarding } = useApp();
  const link = useRef<ReturnType<typeof readEmailLink> | undefined>(undefined);
  const pending = useRef(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    if (link.current === undefined) {
      link.current = readEmailLink(window.location.search);
      // Keep the token in memory, out of history and subsequent referrers.
      window.history.replaceState(window.history.state, "", "/auth/confirm");
    }
    if (!link.current) setMessage(invalidEmailLink);
    setReady(true);
  }, []);

  const confirm = async () => {
    if (pending.current || !link.current || complete) return;
    const sb = getSupabase();
    if (!sb) { setMessage("Email confirmation isn't available in preview."); return; }
    pending.current = true; setBusy(true); setMessage(null);
    try {
      const result = await confirmEmailLink(sb.auth, link.current);
      // Never fall back to an existing signed-in session after a failed link.
      if (!result.destination) { setMessage(result.message); setComplete(true); return; }
      link.current = null;
      finishOnboarding();
      window.location.replace(result.destination);
    } catch {
      setMessage("We couldn't verify your link. Check your connection and try again.");
    } finally { pending.current = false; setBusy(false); }
  };

  const recovery = link.current?.type === "recovery" || link.current?.type === "invite";
  return <>
    <NavBar title={recovery ? "Set your password" : "Confirm your email"} />
    <div className="px-4 pt-4">
      {!ready ? <div role="status" aria-label="Preparing email confirmation"><Skeleton className="h-6 w-2/3" /><Skeleton className="mt-4 h-[46px] w-full" /></div> : <>
        {link.current && !complete && <><p className="text-body text-charcoal-60">{recovery ? "Continue to verify your email link and choose your password." : "Continue to verify this email link for your Fellowsheap account."}</p><Button className="mt-5 w-full" onClick={confirm} disabled={busy}>{busy ? "Verifying…" : recovery ? "Continue to password" : "Confirm email"}</Button></>}
        {message && <p className="mt-4 text-body" role="status">{message}</p>}
        <Link className="mt-6 inline-block text-body underline underline-offset-4" href={recovery ? "/reset-password" : "/sign-in"}>{recovery ? "Request a new reset link" : "Back to sign in"}</Link>
      </>}
    </div>
  </>;
}
