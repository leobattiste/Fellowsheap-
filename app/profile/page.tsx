"use client";
import Link from "next/link";
import { BadgeCheck, CreditCard, Sprout, LayoutDashboard, Bell, Shield, LifeBuoy, FileText, ScrollText, Users, LogOut, RotateCcw, Gauge, UserRound } from "lucide-react";
import { useApp } from "@/lib/store";
import { NavBar, Group, Row, Switch } from "@/components/ui";

export default function Profile() {
  const { me, session, signOut, resetDemo, setListingHidden, showToast, mode, signedIn, listing } = useApp();
  const initials = me.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  const renews = me.membership && new Date(me.membership.renews).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <NavBar title="Profile" />
      {!signedIn ? (
        <Group footer="Browse freely. You'll need an account to save, message or book Fellows.">
          <Link href="/sign-in" className="flex items-center gap-3.5 p-4 active:bg-charcoal/5">
            <span className="grid h-[60px] w-[60px] place-items-center rounded-full border border-line text-forest"><UserRound className="h-7 w-7" /></span>
            <div className="flex-1">
              <div className="text-title3 font-semibold">Sign in or create account</div>
              <div className="text-subhead text-charcoal-60">Join Fellowsheap for free</div>
            </div>
          </Link>
        </Group>
      ) : (
      <Group>
        <Link href="/profile/account" className="flex items-center gap-3.5 p-4 active:bg-charcoal/5">
          <span className="grid h-[60px] w-[60px] place-items-center rounded-full bg-forest font-serif text-title2 font-semibold text-cream">{initials}</span>
          <div className="min-w-0 flex-1">
            <div className="text-title3 font-semibold">{me.name}</div>
            <div className="truncate text-subhead text-charcoal-60">{me.email || me.city}</div>
            <div className="mt-0.5 flex items-center gap-1 text-footnote">
              <BadgeCheck className={me.verified ? "h-4 w-4 text-forest" : "h-4 w-4 text-charcoal/40"} />
              <span className={me.verified ? "text-forest" : "text-charcoal-60"}>{me.verified ? "Identity verified" : "Verify your identity"}</span>
            </div>
          </div>
        </Link>
      </Group>
      )}

      {signedIn && <>
      <Group header="Membership" footer={me.membership ? `Renews ${renews}. Bookings are paid separately to each Fellow.` : "Membership unlocks full profiles, messaging and booking."}>
        <Row icon={<CreditCard className="h-[17px] w-[17px]" />} label="Membership" href="/profile/membership"
          detail={me.membership ? (me.membership.plan === "annual" ? "Annual" : "Monthly") : <span className="font-semibold text-forest">Join</span>} />
      </Group>

      <Group header="Fellow" footer={me.isFellow ? "Hiding your listing keeps your account and reviews but removes you from Discover." : "Listing yourself is free. Set your own rates and hours."}>
        {me.isFellow ? (
          <>
            <Row icon={<LayoutDashboard className="h-[17px] w-[17px]" />} iconBg="#6B6B6B" label="Fellow dashboard" href="/dashboard" detail={listing && listing.approved === false ? "In review" : undefined} />
            <Row icon={<Sprout className="h-[17px] w-[17px]" />} iconBg="#555555" label="Edit listing" href="/dashboard/listing" />
            <Row label="Show my listing" right={<Switch label="Show my listing" checked={!me.fellowHidden}
              onChange={(v) => { setListingHidden(!v); showToast(v ? "Listing visible" : "Listing hidden"); }} />} />
          </>
        ) : (
          <Row icon={<Sprout className="h-[17px] w-[17px]" />} iconBg="#6B6B6B" label="Become a Fellow" href="/dashboard/listing" />
        )}
      </Group>

      <Group header="Settings">
        <Row icon={<UserRound className="h-[17px] w-[17px]" />} iconBg="#3A3A3A" label="Account" href="/profile/account" />
        <Row icon={<Bell className="h-[17px] w-[17px]" />} iconBg="#2B2B2B" label="Notifications" href="/profile/notifications" />
        <Row icon={<Shield className="h-[17px] w-[17px]" />} iconBg="#161616" label="Privacy & Safety" href="/profile/safety" />
      </Group>
      </>}

      <Group header="Support">
        <Row icon={<LifeBuoy className="h-[17px] w-[17px]" />} iconBg="#555555" label="Help & feedback" href="mailto:support@fellowsheap.com" />
        <Row icon={<Users className="h-[17px] w-[17px]" />} iconBg="#8A8A8A" label="Community guidelines" href="/legal/guidelines" />
        <Row icon={<ScrollText className="h-[17px] w-[17px]" />} iconBg="#444444" label="Terms of service" href="/legal/terms" />
        <Row icon={<FileText className="h-[17px] w-[17px]" />} iconBg="#444444" label="Privacy policy" href="/legal/privacy" />
      </Group>

      {(me.isAdmin || mode === "demo") && (
        <Group header="Admin">
          <Row icon={<Gauge className="h-[17px] w-[17px]" />} iconBg="#161616" label="Admin dashboard" href="/admin" />
        </Group>
      )}

      {(session || mode === "demo") && (
        <Group className="mt-6" footer={mode === "demo" ? "Demo mode: data stays on this device." : undefined}>
          {session && <Row icon={<LogOut className="h-[17px] w-[17px]" />} iconBg="#2B2B2B" label="Sign out" destructive onClick={() => signOut().then(() => showToast("Signed out"))} />}
          {mode === "demo" && <Row icon={<RotateCcw className="h-[17px] w-[17px]" />} iconBg="#8A8A8A" label="Reset demo data" onClick={() => { resetDemo(); showToast("Demo reset"); }} />}
        </Group>
      )}
      <p className="pb-4 pt-6 text-center font-serif text-subhead text-charcoal-60">fellowsheap. · Good company, on your terms.</p>
    </>
  );
}
