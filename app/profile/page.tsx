"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Dumbbell, Edit, Mail, Lock, LayoutDashboard } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Group, Row } from "@/components/ui";
import { EditProfileSheet } from "@/components/edit-profile-sheet";

export default function Page() { return <Suspense><AccountSettings /></Suspense>; }

function AccountSettings() {
  const { me } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (params.get("edit") === "1") { setEdit(true); router.replace("/profile"); } }, [params, router]);

  return (
    <>
      <Group header="Account">
        <Row icon={<Edit className="h-6 w-6" />} label="Edit profile" sub="Photo, name, bio and links" onClick={() => setEdit(true)} chevron />
        <Row icon={<Mail className="h-6 w-6" />} label={<span className="break-all">{me.email || "Not set"}</span>} />
        <Row icon={<Lock className="h-6 w-6" />} label="Change password" href="/profile/password" />
      </Group>

      <Group header="Partner" footer={me.partner ? "Your partner profile, bookings, customers, reviews and payouts are in Dashboard." : undefined}>
        {me.partner
          ? <Row icon={<LayoutDashboard className="h-6 w-6" />} label="Dashboard" href="/dashboard" />
          : <Row icon={<Dumbbell className="h-6 w-6" />} label="Become a partner" sub="ID check and a one-time $39 fee" href="/dashboard" />}
      </Group>

      <EditProfileSheet open={edit} onClose={() => setEdit(false)} />
    </>
  );
}
