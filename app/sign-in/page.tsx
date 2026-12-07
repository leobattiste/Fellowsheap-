"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui";

/** One page for both: email and password only. Profile details come next, on the setup screen. */
export default function SignInPage() {
  return <Suspense><SignIn /></Suspense>;
}

function SignIn() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { showToast, mode: appMode, finishOnboarding } = useApp();
  const [mode, setMode] = useState<"up" | "in">("up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const valid = emailOk && password.length >= 8;

  /** New or incomplete profiles go to setup; complete ones go to Explore. */
  const routeAfter = async (userId: string | undefined, isNew: boolean) => {
    finishOnboarding();
    if (isNew) return router.replace("/profile/account?setup=1");
    if (next && next.startsWith("/") && !next.startsWith("//")) return router.replace(next);
    const sb = getSupabase();
    if (sb && userId) {
      const { data } = await sb.from("profiles").select("username, display_name").eq("id", userId).maybeSingle();
      if (!data?.username || !data.display_name) return router.replace("/profile/account?setup=1");
    }
    router.replace("/explore");
  };

  const submit = async () => {
    if (!valid) return;
    setError(null);
    const sb = getSupabase();
    if (!sb) {
      showToast(mode === "up" ? "Account created" : "Signed in");
      return routeAfter(undefined, mode === "up");
    }
    setBusy(true);
    const e = email.trim().toLowerCase();
    if (mode === "up") {
      const res = await sb.auth.signUp({ email: e, password, options: { emailRedirectTo: `${location.origin}/profile/account?setup=1` } });
      setBusy(false);
      if (res.error) return setError(res.error.message);
      if (!res.data.session) return setSent("confirm");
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
    if (!sb || !emailOk) return setError("Enter your email first, then tap Forgot password.");
    setBusy(true);
    const { error: e } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset-password` });
    setBusy(false);
    if (e) return setError(e.message);
    setSent("reset");
  };

  if (sent) return (
    <div className="px-4 pt-0.5">
      <h1 className="text-largetitle font-bold">Check your email</h1>
      <p className="mt-2 text-body text-charcoal-60">
        {sent === "confirm"
          ? `We sent a confirmation link to ${email}. Open it to finish creating your account.`
          : `We sent a password reset link to ${email}.`}
      </p>
      <button onClick={() => setSent(null)} className="mt-4 text-body text-forest underline underline-offset-4">Back</button>
    </div>
  );

  return (
    <div className="px-4">
      <h1 className="pt-0.5 text-largetitle font-bold">{mode === "up" ? "Sign up" : "Sign in"}</h1>

      <div role="tablist" className="mt-3 flex border-b border-line">
        {(["up", "in"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); }}
            className={clsx("-mb-px h-[46px] flex-1 border-b-2 text-body", mode === m ? "border-forest text-forest" : "border-transparent text-charcoal-60")}>
            {m === "up" ? "Sign up" : "Sign in"}
          </button>
        ))}
      </div>

      <form className="mt-5 flex flex-col gap-2.5" onSubmit={(ev) => { ev.preventDefault(); submit(); }}>
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" inputMode="email" autoCapitalize="none" placeholder="you@example.com" />
        <Field label="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "up" ? "new-password" : "current-password"} placeholder="8+ characters" />
        {error && <p className="px-1 text-footnote text-[#D92D20]" role="alert">{error}</p>}
        <Button type="submit" className="mt-2 w-full" disabled={!valid || busy}>{busy ? "One moment…" : mode === "up" ? "Sign up" : "Sign in"}</Button>
      </form>

      {mode === "in" && appMode === "live" && <button onClick={reset} className="mt-3 w-full text-body text-forest">Forgot password?</button>}
      {mode === "up" && (
        <p className="mt-4 text-footnote text-charcoal-60">
          Any email works. By creating an account you confirm you&apos;re 18 or older and agree to the{" "}
          <Link href="/legal/terms" className="underline underline-offset-2">Terms</Link> and{" "}
          <Link href="/legal/privacy" className="underline underline-offset-2">Privacy Policy</Link>. Students verify their school email later, when they start a campaign.
        </p>
      )}
      {appMode === "preview" && <p className="pt-4 text-caption text-charcoal-60">Preview mode: accounts are stored on this device.</p>}
    </div>
  );
}

function Field({ label, value, onChange, ...p }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="flex h-[46px] items-center gap-3 rounded-full border border-line px-4">
      <span className="w-20 shrink-0 text-body">{label}</span>
      <input {...p} value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 bg-transparent text-body placeholder:text-charcoal/40 focus:outline-none" />
    </label>
  );
}
