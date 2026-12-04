"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { useApp } from "@/lib/store";
import { NavBar, Group, Button } from "@/components/ui";

export default function ResetPassword() {
  const router = useRouter();
  const { showToast } = useApp();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    const { error: e } = await getSupabase()!.auth.updateUser({ password: pw });
    setBusy(false);
    if (e) return setError(e.message);
    showToast("Password updated");
    router.replace("/discover");
  };

  return (
    <>
      <NavBar title="New password" large={false} />
      <Group className="mt-4" footer="Use at least 8 characters.">
        <label className="row-card flex min-h-[46px] items-center gap-3 rounded-group border border-line px-2.5">
          <span className="w-24 text-body">Password</span>
          <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className="h-[46px] flex-1 bg-transparent text-body focus:outline-none" />
        </label>
      </Group>
      {error && <p className="mx-8 mt-3 text-footnote text-[#2B2B2B]" role="alert">{error}</p>}
      <div className="px-4 pt-6"><Button className="w-full" disabled={pw.length < 8 || busy} onClick={save}>Save password</Button></div>
    </>
  );
}
