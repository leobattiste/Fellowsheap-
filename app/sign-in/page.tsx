"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "@/components/hi";
import { useApp } from "@/lib/store";
import { getSupabase } from "@/lib/supabase";
import { NavBar, Button, Group, Segmented } from "@/components/ui";

const ageFrom = (iso: string) => {
  const b = new Date(iso + "T00:00:00"), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
};

export default function SignIn() {
  const router = useRouter();
  const { updateProfile, showToast, mode: appMode } = useApp();
  const [mode, setMode] = useState<"in" | "up">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [username, setUsername] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);

  const age = birthdate ? ageFrom(birthdate) : null;
  const underage = age !== null && age < 18;
  const emailOk = /\S+@\S+\.\S+/.test(email);
  const userOk = /^[a-z0-9_]{3,20}$/.test(username);
  const valid = emailOk && password.length >= 8 && (mode === "in" || (name.trim().length >= 2 && userOk && age !== null && !underage && agree));

  const submit = async () => {
    setError(null);
    const sb = getSupabase();
    if (!sb) {
      if (name.trim()) await updateProfile({ name: name.trim(), username });
      showToast(mode === "up" ? "Account created" : "Signed in");
      return router.push("/explore");
    }
    setBusy(true);
    if (mode === "up") {
      const { data: taken } = await sb.rpc("public_profile", { p_username: username });
      if (taken) { setBusy(false); return setError("That username is taken. Try another."); }
    }
    const res = mode === "up"
      ? await sb.auth.signUp({ email, password, options: { data: { full_name: name.trim(), username, birthdate }, emailRedirectTo: `${location.origin}/explore` } })
      : await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) return setError(res.error.message === "Invalid login credentials" ? "That email and password don't match. Try again or reset your password." : res.error.message);
    if (mode === "up" && !res.data.session) return setSent("confirm");
    showToast(mode === "up" ? "Welcome to Fellowsheap" : "Signed in");
    router.push("/explore");
  };

  const reset = async () => {
    const sb = getSupabase();
    if (!sb || !emailOk) return setError("Enter your email first, then tap Forgot password.");
    setBusy(true);
    const { error: e } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` });
    setBusy(false);
    if (e) return setError(e.message);
    setSent("reset");
  };

  if (sent) return (
    <>
      <NavBar title="" back large={false} />
      <div className="px-8 pt-16 text-center">
        <Mail className="h-6 w-6 mx-auto text-forest" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-title1 font-semibold">Check your email</h1>
        <p className="mt-2 text-subhead text-charcoal-60">
          {sent === "confirm"
            ? `We sent a confirmation link to ${email}. Open it on this device to finish signing up.`
            : `We sent a password reset link to ${email}.`}
        </p>
      </div>
    </>
  );

  return (
    <>
      <NavBar title={mode === "up" ? "Create account" : "Sign in"} back />
      <div className="px-4 pt-1"><Segmented value={mode} onChange={(m) => { setMode(m); setError(null); }} options={[{ value: "up", label: "Create account" }, { value: "in", label: "Sign in" }]} /></div>
      <Group className="mt-5" footer={mode === "up" ? "Your name and username are shown on your profile. Your email stays private." : undefined}>
        {mode === "up" && <Input label="Name" value={name} onChange={(v) => setName(v.slice(0, 60))} autoComplete="name" placeholder="First and last" />}
        {mode === "up" && <Input label="Username" value={username} onChange={(v) => setUsername(v.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))} autoComplete="username" autoCapitalize="none" placeholder="3 to 20 letters or numbers" />}
        <Input label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" inputMode="email" autoCapitalize="none" />
        <Input label="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "up" ? "new-password" : "current-password"} placeholder="8+ characters" />
      </Group>
      {mode === "up" && (
        <Group footer={underage ? <span className="text-[#2B2B2B]">You must be 18 or older to use Fellowsheap.</span> : "Your birthday stays private. It's only used to confirm you're 18 or older."}>
          <Input label="Birthday" type="date" value={birthdate} onChange={setBirthdate} autoComplete="bday" max={new Date().toISOString().slice(0, 10)} />
        </Group>
      )}
      {mode === "up" && (
        <label className="mx-8 mt-4 flex items-start gap-3 text-footnote text-charcoal-60">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-forest" />
          I&apos;m 18 or older and agree to the Terms, Privacy Policy and Community Guidelines.
        </label>
      )}
      {error && <p className="mx-8 mt-3 text-footnote text-[#2B2B2B]" role="alert">{error}</p>}
      <div className="px-4 pt-6">
        <Button className="w-full" disabled={!valid || busy} onClick={submit}>{busy ? "One moment…" : mode === "up" ? "Create account" : "Sign in"}</Button>
        {mode === "in" && appMode === "live" && <button onClick={reset} className="mt-3 w-full text-body text-forest">Forgot password?</button>}
        {mode === "up" && username && !userOk && <p className="mt-2 text-center text-footnote text-charcoal-60">Usernames need at least 3 characters</p>}
      </div>
      {appMode === "preview" && <p className="px-8 pt-4 text-center text-caption text-charcoal-60">Preview mode: accounts are stored on this device.</p>}
    </>
  );
}

function Input({ label, value, onChange, ...p }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="row-card flex min-h-[46px] items-center rounded-full border border-line p-4">
      <span className="flex flex-1 items-center gap-3">
        <span className="w-24 shrink-0 text-body">{label}</span>
        <input {...p} value={value} onChange={(e) => onChange(e.target.value)} className="h-6 min-w-0 flex-1 bg-transparent text-body placeholder:text-charcoal/35 focus:outline-none" />
      </span>
    </label>
  );
}
