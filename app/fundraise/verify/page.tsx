"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui";

/** Landing page for the link in the school verification email. */
export default function VerifyPage() {
  return <Suspense><Verify /></Suspense>;
}

function Verify() {
  const code = useSearchParams().get("code") ?? "";
  const router = useRouter();
  const { signedIn, loading, hydrated, verifySchoolCode, me } = useApp();
  const [state, setState] = useState<"working" | "done" | "failed">("working");
  const ran = useRef(false);

  useEffect(() => {
    if (!hydrated || loading || ran.current) return;
    if (!signedIn) { router.replace(`/sign-in?next=${encodeURIComponent(`/fundraise/verify?code=${code}`)}`); return; }
    ran.current = true;
    if (me.student) { setState("done"); return; }
    if (!/^\d{6}$/.test(code.trim())) { setState("failed"); return; } // no toast for a missing or broken link
    verifySchoolCode(code).then((ok) => setState(ok ? "done" : "failed"));
  }, [hydrated, loading, signedIn, code, verifySchoolCode, router, me.student]);

  return (
    <div className="px-4 pt-0.5">
      <h1 className="text-largetitle font-bold">{state === "done" ? "You're verified" : state === "failed" ? "Link didn't work" : "Verifying…"}</h1>
      <p className="mt-2 text-body text-charcoal-60">
        {state === "done" && "Your school email is confirmed. You can start a campaign now."}
        {state === "failed" && "The link may have expired or already been used. Request a new code on the Fundraise page."}
        {state === "working" && "Confirming your school email."}
      </p>
      {state !== "working" && (
        <Link href={state === "done" ? "/fundraise/edit" : "/fundraise"} className="mt-5 block lg:w-fit">
          <Button className="w-full lg:px-8">{state === "done" ? "Start a campaign" : "Go to Fundraise"}</Button>
        </Link>
      )}
    </div>
  );
}
