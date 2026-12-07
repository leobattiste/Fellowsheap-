"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, FileText, ScrollText, Users, LogOut, Gauge, LifeBuoy, School, Edit, Wallet, Ban, Mail, Lock, Trash2, MessageCircle } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Group, Row, Avatar, Verified, Switch, Sheet, Button } from "@/components/ui";
import { VerifySheet } from "@/components/verify-sheet";

export default function Settings() {
  const { me, signOut, showToast, mode, updateProfile, connectPayouts, deleteAccount } = useApp();
  const router = useRouter();
  const [verify, setVerify] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState("");

  return (
    <>
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Settings</h1></div>

      <Group>
        <Link href={`/u/${me.username ?? me.id}`} className="row-card flex items-center gap-3.5 rounded-[20px] border border-line p-4">
          <Avatar person={{ id: me.id || "me", name: me.name || "?", avatarUrl: me.avatarUrl }} size={60} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-title3 font-semibold">{me.name}{me.student && <Verified className="h-5 w-5 text-forest" />}</div>
            <div className="truncate text-subhead text-charcoal-60">{me.username ? `@${me.username}` : "Choose a username"}</div>
            <div className="truncate text-footnote text-charcoal-60">View your profile</div>
          </div>
        </Link>
      </Group>

      <Group header="Account">
        <Row icon={<Edit className="h-6 w-6" />} label="Edit profile" sub="Photo, name, username, bio, college" href="/profile/account" />
        <Row icon={<Mail className="h-6 w-6" />} label="Email" detail={me.email || "Not set"} />
        <Row icon={<Lock className="h-6 w-6" />} label="Change password" href="/reset-password" />
      </Group>

      <Group header="Student">
        <Row icon={<School className="h-6 w-6" />} label="Student verification"
          detail={me.student ? "Verified" : "Not verified"}
          sub={me.student ? me.schoolEmail ?? undefined : "Needed to start a campaign"}
          onClick={me.student ? undefined : () => setVerify(true)} chevron={!me.student} />
        {me.student && (
          <Row icon={<Wallet className="h-6 w-6" />} label="Payouts" detail={me.payouts?.enabled ? "Ready" : me.payouts?.connected ? "Finish setup" : "Not set up"}
            onClick={me.payouts?.enabled ? undefined : connectPayouts} chevron={!me.payouts?.enabled} />
        )}
      </Group>

      <Group header="Notifications">
        <Row icon={<Bell className="h-6 w-6" />} label="Notification settings" href="/profile/notifications" />
      </Group>

      <Group header="Privacy and safety" footer="When message requests are off, people you haven't talked with can't message you.">
        <Row icon={<MessageCircle className="h-6 w-6" />} label="Allow message requests"
          right={<Switch label="Allow message requests" checked={me.allowRequests} onChange={async (v) => { if (await updateProfile({ allowRequests: v })) showToast(v ? "Message requests on" : "Message requests off"); }} />} />
        <Row icon={<Ban className="h-6 w-6" />} label="Blocked people" href="/profile/blocked" />
      </Group>

      <Group header="Help and legal">
        <Row icon={<LifeBuoy className="h-6 w-6" />} label="FAQs and help" href="/help" />
        <Row icon={<Users className="h-6 w-6" />} label="Community guidelines" href="/legal/guidelines" />
        <Row icon={<ScrollText className="h-6 w-6" />} label="Terms of service" href="/legal/terms" />
        <Row icon={<FileText className="h-6 w-6" />} label="Privacy policy" href="/legal/privacy" />
      </Group>

      {(me.isAdmin || mode === "preview") && (
        <Group header="Admin">
          <Row icon={<Gauge className="h-6 w-6" />} label="Review campaigns and reports" href="/admin" />
        </Group>
      )}

      <Group className="mt-6">
        <button onClick={() => signOut().then(() => { showToast("Signed out"); router.push("/explore"); })}
          className="row-card flex min-h-[46px] w-full items-center gap-3 rounded-[28px] border border-line p-4 text-left text-body text-[#D92D20]">
          <LogOut className="h-6 w-6" />Sign out
        </button>
        <button onClick={() => { setTyped(""); setConfirmDelete(true); }}
          className="row-card flex min-h-[46px] w-full items-center gap-3 rounded-[28px] border border-line p-4 text-left text-body text-[#D92D20]">
          <Trash2 className="h-6 w-6" />Delete account
        </button>
      </Group>
      {mode === "preview" && <p className="px-4 pt-4 text-footnote text-charcoal-60">Preview mode: sample campaigns, nothing is charged, data stays on this device.</p>}

      <VerifySheet open={verify} onClose={() => setVerify(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete account" detent="medium">
        <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          <p className="text-subhead text-charcoal-60">This permanently deletes your profile, messages and bookmarks, and closes your campaigns. Donations already made stay with the students who received them. This can&apos;t be undone.</p>
          <p className="mt-4 text-body">Type <b>DELETE</b> to confirm.</p>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Type DELETE to confirm"
            className="mt-2 h-[46px] w-full rounded-full border border-line px-4 text-body outline-none" />
          <Button className="mt-3 w-full !border-[#D92D20] !bg-[#D92D20]" disabled={typed !== "DELETE"}
            onClick={async () => { if (await deleteAccount()) { setConfirmDelete(false); router.push("/explore"); } }}>Delete my account</Button>
        </div>
      </Sheet>
    </>
  );
}
