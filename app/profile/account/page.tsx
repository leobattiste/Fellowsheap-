"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { NavBar } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";

export default function Page() { return <Suspense><SetupProfile /></Suspense>; }

/** First-run profile setup after sign-up. Editing later happens in the Edit profile sheet. */
function SetupProfile() {
  const params = useSearchParams();
  const setup = params.get("setup") === "1";
  const { signedIn, loading } = useApp();
  const router = useRouter();
  useEffect(() => { if (!loading && !signedIn) router.replace("/sign-in"); }, [signedIn, loading, router]);
  useEffect(() => { if (!setup) router.replace("/profile?edit=1"); }, [setup, router]);
  if (!setup) return null;
  return (
    <>
      <NavBar small title="Set up your profile" />
      <ProfileForm setup isStudent={params.get("student") === "1"} />
    </>
  );
}
