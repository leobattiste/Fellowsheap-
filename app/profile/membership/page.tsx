"use client";
import { useApp } from "@/lib/store";
import { PRICING } from "@/lib/demo-data";
import { NavBar, Group, Row } from "@/components/ui";
import { MembershipPitch } from "@/components/membership";

export default function Membership() {
  const { me, cancelMembership, subscribe, showToast } = useApp();
  const m = me.membership;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });

  if (!m) return (<><NavBar title="Membership" back large={false} /><div className="pb-8 pt-4"><MembershipPitch /></div></>);

  const P = PRICING[m.plan];
  return (
    <>
      <NavBar title="Membership" back />
      <div className="mx-4 mt-2 rounded-[20px] border border-line p-2.5 text-forest">
        <div className="font-serif text-[15px] opacity-80">fellowsheap. member</div>
        <div className="mt-6 text-title1 font-semibold">{P.label} plan</div>
        <div className="text-subhead opacity-80">${P.price} per {P.period} · since {fmt(m.since)}</div>
      </div>
      <Group header="Billing" footer="Bookings are charged separately, only when a Fellow accepts.">
        <Row label="Next renewal" detail={fmt(m.renews)} />
        <Row label="Payment method" detail="Test mode" />
        <Row label="Billing history" detail="No charges yet" />
      </Group>
      <Group header="Change plan">
        {m.plan === "monthly"
          ? <Row label="Switch to annual" sub={`$${PRICING.annual.price}/year, about $${(PRICING.annual.price / 12).toFixed(2)}/month`} chevron onClick={() => { subscribe("annual"); showToast("Switched to annual"); }} />
          : <Row label="Switch to monthly" sub={`$${PRICING.monthly.price}/month`} chevron onClick={() => { subscribe("monthly"); showToast("Switched to monthly"); }} />}
      </Group>
      <Group className="mt-6" footer="You keep access until the end of the current period.">
        <Row label="Cancel membership" destructive onClick={() => { cancelMembership(); showToast("Membership cancelled"); }} />
      </Group>
    </>
  );
}
