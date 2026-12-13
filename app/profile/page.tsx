"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { School, Edit, Mail, Lock, LayoutDashboard } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Group, Row } from "@/components/ui";
import { VerifySheet } from "@/components/verify-sheet";
import { EditProfileSheet } from "@/components/edit-profile-sheet";

export default function Page() { return <Suspense><AccountSettings /></Suspense>; }

function AccountSettings() {
  const { me } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const [verify, setVerify] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (params.get("edit") === "1") { setEdit(true); router.replace("/profile"); } }, [params, router]);

  return (
    <>
      <Group header="Account">
        <Row icon={<Edit className="h-6 w-6" />} label="Edit profile" sub="Photo, name, bio, school and links" onClick={() => setEdit(true)} chevron />
        <Row icon={<Mail className="h-6 w-6" />} label={<span className="break-all">{me.email || "Not set"}</span>} />
        <Row icon={<Lock className="h-6 w-6" />} label="Change password" href="/profile/password" />
      </Group>

      <Group header="Student" footer={me.student ? "Your companion profile, bookings, customers, reviews and payouts are in Dashboard." : undefined}>
        <Row icon={<School className="h-6 w-6" />} label="Student verification"
          detail={me.student ? "Verified" : "Not verified"}
          sub={me.student ? me.schoolEmail ?? undefined : "Needed to be a companion"}
          onClick={me.student ? undefined : () => setVerify(true)} chevron={!me.student} />
        {me.student && <Row icon={<LayoutDashboard className="h-6 w-6" />} label="Dashboard" href="/dashboard" />}
      </Group>

      <VerifySheet open={verify} onClose={() => setVerify(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
      <EditProfileSheet open={edit} onClose={() => setEdit(false)} />
    </>
  );
}
