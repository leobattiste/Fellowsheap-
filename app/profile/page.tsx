"use client";
import { useState } from "react";
import Link from "next/link";
import { School, Edit, Wallet, Mail, Lock } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Group, Row, Avatar } from "@/components/ui";
import { VerifySheet } from "@/components/verify-sheet";

export default function AccountSettings() {
  const { me } = useApp();
  const [verify, setVerify] = useState(false);

  return (
    <>
      <Group>
        <Link href={`/u/${me.username ?? me.id}`} className="row-card flex items-center gap-3.5 rounded-[20px] border border-line p-4">
          <Avatar person={{ id: me.id || "me", name: me.name || "?", avatarUrl: me.avatarUrl }} size={60} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-title3 font-semibold">{me.name}</div>
            <div className="truncate text-subhead text-charcoal-60">{me.username ? `@${me.username}` : "Choose a username"}</div>
            <div className="truncate text-footnote text-charcoal-60">View your profile</div>
          </div>
        </Link>
      </Group>

      <Group header="Account">
        <Row icon={<Edit className="h-6 w-6" />} label="Edit profile" sub="Photo, name, school, interests and links" href="/profile/account" />
        <Row icon={<Mail className="h-6 w-6" />} label={<span className="break-all">{me.email || "Not set"}</span>} />
        <Row icon={<Lock className="h-6 w-6" />} label="Change password" href="/profile/password" />
      </Group>

      <Group header="Student">
        <Row icon={<School className="h-6 w-6" />} label="Student verification"
          detail={me.student ? "Verified" : "Not verified"}
          sub={me.student ? me.schoolEmail ?? undefined : "Needed to start a campaign"}
          onClick={me.student ? undefined : () => setVerify(true)} chevron={!me.student} />
        {me.student && (
          <Row icon={<Wallet className="h-6 w-6" />} label="Payouts" detail={me.payouts?.connected ? "Manage" : "Set up"}
            href="/fundraise/payouts" />
        )}
      </Group>

      <VerifySheet open={verify} onClose={() => setVerify(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />

    </>
  );
}
