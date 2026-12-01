"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { useApp } from "@/lib/store";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { NavBar, Button, Group, Segmented } from "@/components/ui";

export default function SignIn() {
  const router = useRouter();
  const { updateMe, showToast } = useApp();
  const [mode, setMode] = useState<"in" | "up">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 8 && (mode === "in" || (name.trim() && adult));

  const submit = async () => {
    setError(null);
    setBusy(true);
    const sb = getSupabase();
    if (!sb) {
      updateMe({ email, ...(name.trim() ? { name: name.trim() } : {}) });
      showToast(mode === "up" ? "Account created" : "Signed in");
      setBusy(false);
      return router.push("/discover");
    }
    const res = mode === "up"
      ? await sb.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${location.origin}/discover` } })
      : await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    if (mode === "up" && !res.data.session) return setSent(true);
    if (name.trim()) updateMe({ name: name.trim() });
    router.push("/discover");
  };

  if (sent) return (
    <>
      <NavBar title="" back large={false} />
      <div className="px-8 pt-16 text-center">
        <Mail className="mx-auto h-14 w-14 text-forest" strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-title1 font-semibold">Check your email</h1>
        <p className="mt-2 text-subhead text-charcoal-60">We sent a confirmation link to {email}. Open it on this device to finish signing up.</p>
      </div>
    </>
  );

  return (
    <>
      <NavBar title={mode === "up" ? "Create account" : "Sign in"} back />
      <div className="px-4 pt-1"><Segmented value={mode} onChange={setMode} options={[{ value: "up", label: "Create account" }, { value: "in", label: "Sign in" }]} /></div>
      <Group className="mt-5">
        {mode === "up" && <Input label="Name" value={name} onChange={setName} autoComplete="name" />}
        <Input label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Input label="Password" type="password" value={password} onChange={setPassword} autoComplete={mode === "up" ? "new-password" : "current-password"} placeholder="8+ characters" />
      </Group>
      {mode === "up" && (
        <label className="mx-8 mt-4 flex items-start gap-3 text-footnote text-charcoal-60">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-5 w-5 accent-forest" />
          I&apos;m 18 or older and agree to the Terms and Community Guidelines, including that Fellowsheap is for platonic companionship only.
        </label>
      )}
      {error && <p className="mx-8 mt-3 text-footnote text-[#C2453A]" role="alert">{error}</p>}
      <div className="px-4 pt-6">
        <Button className="w-full" disabled={!valid || busy} onClick={submit}>{busy ? "One moment…" : mode === "up" ? "Create account" : "Sign in"}</Button>
      </div>
      {!supabaseConfigured && <p className="px-8 pt-4 text-center text-caption text-charcoal-60">Demo mode: accounts are stored on this device until the database is connected.</p>}
    </>
  );
}

function Input({ label, value, onChange, ...p }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  return (
    <label className="flex min-h-[44px] items-center pl-4">
      <span className="row-sep flex flex-1 items-center gap-3 py-1 pr-4">
        <span className="w-24 text-body">{label}</span>
        <input {...p} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 flex-1 bg-transparent text-body placeholder:text-charcoal/35 focus:outline-none" />
      </span>
    </label>
  );
}
