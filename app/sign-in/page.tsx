"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Eye, EyeOff } from "@/components/hi";
import { useApp } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui";
import { sendSignInLink } from "@/lib/sign-in-link";

export default function SignInPage() {
  return <Suspense><SignIn /></Suspense>;
}

const isSchool = (e: string) => /^[^@\s]+@([a-z0-9-]+\.)+edu$/i.test(e.trim());

function SignIn() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { showToast, mode: appMode, finishOnboarding, requestSchoolCode, verifySchoolCode } = useApp();
  const [mode, setMode] = useState<"up" | "in">(params.get("mode") === "up" ? "up" : "in");
  const [student, setStudent] = useState<null | boolean>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<null | "confirm" | "reset" | "signin">(null);
  const [confirmSchool, setConfirmSchool] = useState<null | { email: string; token?: string }>(null);
  const [code, setCode] = useState("");
  const [linkCooldown, setLinkCooldown] = useState(0);
  const sendingLink = useRef(false);
  useEffect(() => {
    if (!linkCooldown) return;
    const timer = setTimeout(() => setLinkCooldown((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [linkCooldown]);
  const emailLink = async () => {
    if (busy || sendingLink.current || linkCooldown || !emailOk) return;
    const sb = getSupabase();
    if (!sb) return setError("Email sign-in links are available on the live site.");
    sendingLink.current = true; setBusy(true); setError(null);
    try {
      const result = await sendSignInLink(sb.auth, email, location.origin);
      if (!result.sent) { setError(result.message); if (result.limited) setLinkCooldown(60); return; }
      finishOnboarding(); setLinkCooldown(60); setSent("signin");
    } catch { setError("We couldn't send your sign-in link. Check your connection and try again."); }
    finally { sendingLink.current = false; setBusy(false); }
  };

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  // A .edu address is treated as a school email even if they picked "No".
  const schoolEmail = mode === "up" && isSchool(email);
  const schoolOk = student !== true || isSchool(email);
  const valid = emailOk && password.length >= 8 && (mode === "in" || (student !== null && schoolOk));

  const switchTo = (m: "up" | "in") => { setMode(m); setError(null); setPassword(""); };

  /** New accounts go to profile setup; existing ones to Explore unless their profile is incomplete. */
  const routeAfter = async (userId: string | undefined, isNew: boolean) => {
    finishOnboarding();
    if (isNew) return router.replace(`/profile/account?setup=1${student || schoolEmail ? "&student=1" : ""}`);
    if (next && next.startsWith("/") && !next.startsWith("//")) return router.replace(next);
    const sb = getSupabase();
    if (sb && userId) {
      const { data } = await sb.from("profiles").select("username, display_name").eq("id", userId).maybeSingle();
      if (!data?.username || !data.display_name) return router.replace("/profile/account?setup=1");
    }
    router.replace("/explore");
  };

  const submit = async () => {
    if (!valid || busy) return;
    setError(null);
    const sb = getSupabase();
    if (!sb) {
      if (mode === "up" && schoolEmail) { await requestSchoolCode(email); return setConfirmSchool({ email: email.trim().toLowerCase() }); }
      showToast(mode === "up" ? "Account created" : "Signed in");
      return routeAfter(undefined, mode === "up");
    }
    setBusy(true);
    const e = email.trim().toLowerCase();
    if (mode === "up") {
      const res = await sb.auth.signUp({
        email: e, password,
        options: { data: { student: Boolean(student || schoolEmail) }, emailRedirectTo: `${location.origin}/profile/account?setup=1${student || schoolEmail ? "&student=1" : ""}` },
      });
      setBusy(false);
      if (res.error) return setError(res.error.message);
      if (!res.data.session) return setSent("confirm");
      if (schoolEmail) {
        // Confirm the school email now, as part of sign-up, so they never verify again.
        const r = await fetch("/api/verify-school", { method: "POST", headers: { Authorization: `Bearer ${res.data.session.access_token}`, "Content-Type": "application/json" }, body: JSON.stringify({ email: e }) });
        if (r.ok) return setConfirmSchool({ email: e });
        const b = await r.json().catch(() => ({}));
        showToast(b.error ?? "We couldn't send your school code. You can verify later in Settings.");
      }
      showToast("Welcome to Fellowsheap");
      return routeAfter(res.data.user?.id, true);
    }
    const res = await sb.auth.signInWithPassword({ email: e, password });
    setBusy(false);
    if (res.error) return setError(res.error.message === "Invalid login credentials" ? "That email and password don't match. Try again or reset your password." : res.error.message);
    showToast("Signed in");
    routeAfter(res.data.user?.id, false);
  };

  const reset = async () => {
    const sb = getSupabase();
    if (!sb) return setError("Password reset works on the live site.");
    if (!emailOk) return setError("Enter your email address first, then tap Forgot password.");
    setBusy(true);
    const { error: e } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset-password` });
    setBusy(false);
    if (e) return setError(e.message);
    setSent("reset");
  };

  const submitCode = async () => {
    setBusy(true); setError(null);
    const ok = await verifySchoolCode(code);
    setBusy(false);
    if (ok) { finishOnboarding(); router.replace("/profile/account?setup=1&student=1"); }
  };

  if (confirmSchool) return (
    <div className="px-4 pt-0.5">
      <h1 className="text-largetitle font-bold">Confirm your school email</h1>
      <p className="mt-2 text-body text-charcoal-60">
        We sent a 6-digit code and a link to <span className="font-semibold text-charcoal">{confirmSchool.email}</span>. Enter the code or tap the link. This confirms your account and verifies you as a student, so you won&apos;t need to do it again.
      </p>
      <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code"
        aria-label="Verification code" className="mt-5 h-[46px] w-full rounded-full border border-line px-4 text-body tracking-[.3em] outline-none placeholder:tracking-normal placeholder:text-charcoal-60" />
      {error && <p className="mt-2 text-footnote text-[#D92D20]" role="alert">{error}</p>}
      <Button className="mt-3 w-full" onClick={submitCode} disabled={busy || code.length !== 6}>{busy ? "Checking…" : "Confirm"}</Button>
      <div className="mt-3 flex justify-between">
        <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={() => requestSchoolCode(confirmSchool.email).then((err) => err && setError(err))}>Resend code</button>
        <button className="text-subhead text-charcoal-60 underline underline-offset-4" onClick={() => { finishOnboarding(); router.replace("/profile/account?setup=1"); }}>Skip for now</button>
      </div>
    </div>
  );

  if (sent) return (
    <div className="px-4 pt-0.5">
      <h1 className="text-largetitle font-bold">Check your email</h1>
      <p className="mt-2 text-body text-charcoal-60">
        {sent === "confirm" ? `We sent a confirmation link to ${email}. Open it to finish creating your account.` : sent === "signin" ? `If an account exists for ${email.trim().toLowerCase()}, you’ll receive a sign-in link. Open the latest email in this same browser and on this site.` : `We sent a password reset link to ${email}.`}
      </p>
      <button onClick={() => { setSent(null); switchTo("in"); }} className="mt-4 text-body text-forest underline underline-offset-4">Back to sign in</button>
    </div>
  );

  return (
    <div className="px-4">
      <h1 className="pt-0.5 text-largetitle font-bold">{mode === "in" ? "Welcome back" : "Create an account"}</h1>
      {mode === "in" && <p className="mt-1 text-body text-charcoal-60">Sign in to your account to continue.</p>}

      <form className="mt-6 flex flex-col gap-5" onSubmit={(ev) => { ev.preventDefault(); submit(); }}>
        {mode === "up" && (
          <fieldset>
            <legend className="mb-2 text-body font-semibold">Are you a college student?</legend>
            <div className="flex gap-6">
              {([true, false] as const).map((v) => (
                <label key={String(v)} className="flex h-[46px] cursor-pointer items-center gap-2.5 text-body">
                  <input type="radio" name="student" checked={student === v} onChange={() => { setStudent(v); setError(null); }} className="sr-only" />
                  <span className={clsx("grid h-6 w-6 place-items-center rounded-full border", student === v ? "border-forest" : "border-line")} aria-hidden>
                    {student === v && <span className="h-3 w-3 rounded-full bg-forest" />}
                  </span>
                  {v ? "Yes" : "No"}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <label className="block">
          <span className="mb-2 block text-body font-semibold">{mode === "in" ? "Email address" : student === true || schoolEmail ? "Enter your school email" : student === false ? "Enter your personal email" : "Enter your email"}</span>
          <input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder={mode === "in" ? "Enter your email address" : student === true ? "you@school.edu" : "you@example.com"}
            className="h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" />
          {mode === "up" && student && email.includes("@") && !isSchool(email) && (
            <span className="mt-1.5 block text-footnote text-charcoal-60">Use your school address ending in .edu. We&apos;ll use it to verify your enrollment.</span>
          )}
          {mode === "up" && student === false && isSchool(email) && (
            <span className="mt-1.5 block text-footnote text-charcoal-60">That looks like a school email. We&apos;ll confirm it during sign-up and verify you as a student.</span>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-body font-semibold">{mode === "up" ? "Create a password" : "Password"}</span>
          <span className="relative block">
            <input type={show ? "text" : "password"} autoComplete={mode === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "up" ? "At least 8 characters" : "Enter your password"}
              className="h-[46px] w-full rounded-full border border-line pl-4 pr-[52px] text-body outline-none placeholder:text-charcoal-60" />
            <button type="button" onClick={() => setShow((x) => !x)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-0 grid h-[46px] w-[46px] place-items-center text-charcoal-60">
              {show ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
            </button>
          </span>
        </label>

        {mode === "in" && (
          <button type="button" onClick={reset} disabled={busy} className="-mt-2 self-end text-body text-forest">Forgot password?</button>
        )}
        {error && <p className="text-footnote text-[#D92D20]" role="alert">{error}</p>}

        <Button type="submit" className="w-full" disabled={!valid || busy}>{busy ? "One moment…" : mode === "up" ? "Sign up" : "Sign in"}</Button>
        {mode === "in" && <Button type="button" variant="tinted" className="w-full" disabled={!emailOk || busy || linkCooldown > 0} onClick={emailLink}>{linkCooldown ? `Send another link in ${linkCooldown}s` : "Email me a sign-in link"}</Button>}
      </form>

      {mode === "up" && (
        <p className="mt-4 text-center text-footnote text-charcoal-60">
          By signing up, you confirm you&apos;re 18 or older and agree to our{" "}
          <Link href="/legal/terms" className="underline underline-offset-2">Terms of Service</Link> and{" "}
          <Link href="/legal/privacy" className="underline underline-offset-2">Privacy Policy</Link>.
        </p>
      )}
      <p className="mt-5 text-center text-body text-charcoal-60">
        {mode === "in" ? "Don't have an account? " : "Already have an account? "}
        <button onClick={() => switchTo(mode === "in" ? "up" : "in")} className="text-forest underline underline-offset-4">{mode === "in" ? "Sign up" : "Sign in"}</button>
      </p>
      {appMode === "preview" && <p className="pt-4 text-center text-caption text-charcoal-60">Preview mode: accounts are stored on this device.</p>}
    </div>
  );
}
