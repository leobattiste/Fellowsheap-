"use client";
import Link from "next/link";
import { Bell, FileText, ScrollText, Users, LogOut, Gauge, UserRound, LifeBuoy, HandHelping, School, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Group, Row, Avatar, Verified } from "@/components/ui";

export default function Settings() {
  const { me, session, signOut, showToast, mode, signedIn } = useApp();

  return (
    <>
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Settings</h1></div>
      {!signedIn ? (
        <Group footer="Browse freely. You'll need an account to donate with your name, bookmark campaigns, message or fundraise.">
          <Row icon={<UserRound className="h-6 w-6" />} label="Sign in or create account" sub="Joining is free" href="/sign-in" />
        </Group>
      ) : (
        <Group>
          <Link href={`/u/${me.username ?? me.id}`} className="row-card flex items-center gap-3.5 rounded-[20px] border border-line p-4">
            <Avatar person={{ id: me.id || "me", name: me.name || "?", avatarUrl: me.avatarUrl }} size={60} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-title3 font-semibold">{me.name}{me.student && <Verified className="h-5 w-5 text-forest" />}</div>
              <div className="truncate text-subhead text-charcoal-60">{me.username ? `@${me.username}` : "Choose a username"}</div>
              <div className="truncate text-footnote text-charcoal-60">{me.student ? `Verified student${me.college ? ` · ${me.college}` : ""}` : me.email}</div>
            </div>
          </Link>
        </Group>
      )}

      {signedIn && (
        <Group header="Account">
          <Row icon={<Edit className="h-6 w-6" />} label="Edit profile" href="/profile/account" />
          <Row icon={<School className="h-6 w-6" />} label="Student verification" detail={me.student ? "Verified" : "Not verified"} href="/fundraise" />
          <Row icon={<HandHelping className="h-6 w-6" />} label="Your campaigns" href="/fundraise" />
          <Row icon={<Bell className="h-6 w-6" />} label="Notifications" href="/profile/notifications" />
        </Group>
      )}

      <Group header="About">
        <Row icon={<Users className="h-6 w-6" />} label="About Fellowsheap" href="/legal/about" />
        <Row icon={<Users className="h-6 w-6" />} label="Community guidelines" href="/legal/guidelines" />
        <Row icon={<ScrollText className="h-6 w-6" />} label="Terms of service" href="/legal/terms" />
        <Row icon={<FileText className="h-6 w-6" />} label="Privacy policy" href="/legal/privacy" />
        <Row icon={<LifeBuoy className="h-6 w-6" />} label="Help and feedback" href="mailto:support@fellowsheap.com" />
      </Group>

      {(me.isAdmin || mode === "preview") && (
        <Group header="Admin">
          <Row icon={<Gauge className="h-6 w-6" />} label="Review campaigns and reports" href="/admin" />
        </Group>
      )}

      {session && (
        <Group className="mt-6">
          <button onClick={() => signOut().then(() => showToast("Signed out"))} className="row-card flex min-h-[46px] w-full items-center gap-3 rounded-[28px] border border-line p-4 text-left text-body text-[#D92D20]">
            <LogOut className="h-6 w-6" />Sign out
          </button>
        </Group>
      )}
      {mode === "preview" && <p className="px-4 pt-4 text-center text-footnote text-charcoal-60">Preview mode: sample campaigns, nothing is charged, data stays on this device.</p>}
      <p className="pb-4 pt-6 text-center text-subhead text-charcoal-60">Fellowsheap · Help college students afford the essentials.</p>
    </>
  );
}
