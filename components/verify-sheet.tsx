"use client";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import { Button, Sheet } from "./ui";

/**
 * School email verification in a sheet. Step 1: email (skipped when a code is already on its way).
 * Step 2: the 6-digit code, or tap the link in the email.
 */
export function VerifySheet({ open, onClose, email: initial, autoSend }: { open: boolean; onClose: () => void; email?: string; autoSend?: boolean }) {
  const { me, requestSchoolCode, verifySchoolCode } = useApp();
  const [email, setEmail] = useState(initial ?? me.pendingCodeEmail ?? "");
  const [sentTo, setSentTo] = useState<string | null>(me.pendingCodeEmail);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentOnce = useRef(false);

  const send = async (to = email) => {
    setBusy(true); setError(null);
    const err = await requestSchoolCode(to);
    setBusy(false);
    if (err) setError(err); else setSentTo(to.trim().toLowerCase());
  };

  useEffect(() => {
    if (open && autoSend && initial && !sentOnce.current && !me.student) { sentOnce.current = true; setEmail(initial); send(initial); }
  }, [open, autoSend, initial]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (me.student && open) onClose(); }, [me.student]); // eslint-disable-line react-hooks/exhaustive-deps

  const check = async () => {
    setBusy(true); setError(null);
    const ok = await verifySchoolCode(code);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Verify you're a student" detent="medium">
      <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
        {!sentTo ? (
          <>
            <p className="text-subhead text-charcoal-60">Enter your school email ending in .edu. We&apos;ll email you a 6-digit code and a link. Use either one. Your school email stays private.</p>
            <input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.edu"
              aria-label="School email" className="mt-4 h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" />
            {error && <p className="mt-2 text-footnote text-[#D92D20]" role="alert">{error}</p>}
            <Button className="mt-3 w-full" onClick={() => send()} disabled={busy || !email.includes("@")}>{busy ? "Sending…" : "Send code and link"}</Button>
          </>
        ) : (
          <>
            <p className="text-subhead text-charcoal-60">We sent a code and a link to <span className="font-semibold text-charcoal">{sentTo}</span>. Enter the code, or tap the link in the email. Both expire in 15 minutes.</p>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code"
              aria-label="Verification code" className="mt-4 h-[46px] w-full rounded-full border border-line px-4 text-body tracking-[.3em] outline-none placeholder:tracking-normal placeholder:text-charcoal-60" />
            {error && <p className="mt-2 text-footnote text-[#D92D20]" role="alert">{error}</p>}
            <Button className="mt-3 w-full" onClick={check} disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Verify"}</Button>
            <div className="mt-3 flex justify-between">
              <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={() => { setSentTo(null); setCode(""); }}>Use a different email</button>
              <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={() => send(sentTo)} disabled={busy}>Resend</button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
