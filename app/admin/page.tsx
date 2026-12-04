"use client";
import { useCallback, useEffect, useState } from "react";
import { getSupabase, errText, hashTone } from "@/lib/supabase";
import clsx from "clsx";
import { Users, Sprout, ScanFace, CalendarDays, CreditCard, Receipt, Flag, ShieldAlert, Tags, BarChart3, Settings2 } from "@/components/hi";
import { useApp } from "@/lib/store";
import { ACTIVITIES } from "@/lib/demo-data";
import { NavBar, Group, Row, Segmented, Avatar, Verified, Button } from "@/components/ui";

type Tab = "overview" | "fellows" | "moderation";

export default function Admin() {
  const { fellows, bookings, showToast, mode, me, refresh } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [queue, setQueue] = useState([
    { id: "m1", kind: "Message", reason: "Off-platform payment", excerpt: "just venmo me instead and we skip the fees", from: "Member #4821" },
    { id: "m2", kind: "Profile", reason: "Romantic terminology", excerpt: "Looking for a date night companion…", from: "Fellow application" },
    { id: "m3", kind: "Report", reason: "No-show", excerpt: "Fellow didn't arrive and stopped replying", from: "Member #3310" },
  ]);
  // Listings: live data from admin_listings(); demo approves locally.
  type L = { id: string; name: string; city: string; approved: boolean; hidden: boolean; sample: boolean; verified: boolean };
  const [listings, setListings] = useState<L[]>(() => fellows.map((f) => ({ id: f.id, name: f.displayName, city: f.city, approved: f.verified, hidden: false, sample: true, verified: f.verified })));
  const load = useCallback(async () => {
    if (mode !== "live") return;
    const { data, error } = await getSupabase()!.rpc("admin_listings");
    if (error) return showToast(errText(error));
    setListings((data as { id: string; display_name: string; city: string | null; approved: boolean; hidden: boolean; sample: boolean; verified: boolean }[])
      .map((r) => ({ id: r.id, name: r.display_name, city: r.city ?? "Online", approved: r.approved, hidden: r.hidden, sample: r.sample, verified: r.verified })));
  }, [mode, showToast]);
  useEffect(() => { load(); }, [load]);
  const setApproval = async (l: L, approved: boolean) => {
    if (mode === "live") {
      const { error } = await getSupabase()!.rpc("admin_set_approval", { p_fellow: l.id, p_approved: approved });
      if (error) return showToast(errText(error));
      await load(); refresh();
    } else setListings((ls) => ls.map((x) => x.id === l.id ? { ...x, approved } : x));
    showToast(approved ? `${l.name} approved` : `${l.name} unpublished`);
  };
  const pending = listings.filter((l) => !l.approved);

  if (mode === "live" && !me.isAdmin) {
    return (<><NavBar title="Admin" back="/profile" large={false} /><p className="px-8 pt-20 text-center text-subhead text-charcoal-60">This area is for Fellowsheap admins.</p></>);
  }

  return (
    <>
      <NavBar title="Admin" back="/profile" />
      <div className="px-4 pt-1"><Segmented value={tab} onChange={setTab} options={[{ value: "overview", label: "Overview" }, { value: "fellows", label: "Fellows" }, { value: "moderation", label: `Moderation${queue.length ? ` (${queue.length})` : ""}` }]} /></div>

      {tab === "overview" && (
        <>
          <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
            {[
              ["Members", "1,284", "+12% this month"], ["Fellows", String(listings.length), `${pending.length} awaiting review`],
              ["Bookings", String(bookings.length + 214), "this month"], ["MRR", "$9,860", "membership revenue"],
            ].map(([l, v, s]) => (
              <div key={l} className="rounded-[20px] border border-line p-3.5">
                <div className="text-footnote text-charcoal-60">{l}</div>
                <div className="text-title1 font-semibold tabular-nums">{v}</div>
                <div className="text-caption text-charcoal-60">{s}</div>
              </div>
            ))}
          </div>
          <p className="px-8 pt-2 text-center text-caption text-charcoal-60">Sample figures for layout. Wire to Supabase views once live.</p>
          <Group header="Manage">
            {([
              [Users, "#161616", "Users", "All registered accounts"], [Sprout, "#6B6B6B", "Fellows", "Approve and manage listings"],
              [ScanFace, "#3A3A3A", "Verification", "Identity checks"], [CalendarDays, "#555555", "Bookings", "Requests and cancellations"],
              [CreditCard, "#444444", "Memberships", "Subscriptions"], [Receipt, "#8A8A8A", "Transactions", "Payments, refunds, disputes"],
              [Flag, "#2B2B2B", "Reports", "User complaints"], [ShieldAlert, "#2B2B2B", "Moderation", "Flagged profiles and messages"],
              [Tags, "#A8A8A8", "Categories", `${ACTIVITIES.length} activities`], [BarChart3, "#161616", "Analytics", "Growth, retention, conversion"],
              [Settings2, "#161616", "Settings", "Platform policies"],
            ] as const).map(([I, c, l, s]) => (
              <Row key={l} icon={<I className="h-5 w-5" />} iconBg={c} label={l} sub={s} chevron
                onClick={() => l === "Moderation" ? setTab("moderation") : l === "Fellows" ? setTab("fellows") : showToast(`${l} opens with the live database`)} />
            ))}
          </Group>
        </>
      )}

      {tab === "fellows" && (
        <Group header={`${listings.length} listings · ${pending.length} awaiting review`} className="mt-2">
          {listings.map((l) => (
            <Row key={l.id} icon={<Avatar fellow={{ displayName: l.name, photoUrl: fellows.find((f) => f.id === l.id)?.photoUrl, tone: hashTone(l.id) }} size={29} />} iconBg="transparent"
              label={<span className="flex items-center gap-1">{l.name}{l.verified && <Verified className="h-4 w-4" />}{l.sample && <span className="ml-1 rounded-full border border-line px-1.5 text-caption2 font-semibold text-charcoal-60">Sample</span>}</span>}
              sub={`${l.city}${l.hidden ? " · Hidden by Fellow" : ""}`}
              right={!l.approved
                ? <button onClick={() => setApproval(l, true)} className="rounded-full bg-forest px-3 py-1 text-footnote font-semibold text-cream">Approve</button>
                : <button onClick={() => setApproval(l, false)} className="text-footnote text-charcoal-60">Live · Unpublish</button>} />
          ))}
        </Group>
      )}

      {tab === "moderation" && (
        <div className="space-y-3 px-4 pt-4">
          {queue.length ? queue.map((q) => (
            <div key={q.id} className="rounded-[20px] border border-line p-4">
              <div className="flex items-center justify-between">
                <span className={clsx("inline-flex h-[46px] items-center rounded-full px-4 text-footnote font-semibold", q.kind === "Report" ? "border border-forest text-[#5A5A5A]" : "bg-[#2B2B2B]/12 text-[#161616]")}>{q.kind}</span>
                <span className="text-footnote text-charcoal-60">{q.from}</span>
              </div>
              <div className="mt-2 text-headline">{q.reason}</div>
              <p className="mt-1 rounded-[20px] bg-cream px-3 py-2 text-subhead italic text-charcoal/80">“{q.excerpt}”</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="tinted" className="text-subhead" onClick={() => { setQueue(queue.filter((x) => x.id !== q.id)); showToast("Dismissed"); }}>Dismiss</Button>
                <Button variant="dark" className="text-subhead" onClick={() => { setQueue(queue.filter((x) => x.id !== q.id)); showToast("Action taken"); }}>Remove & warn</Button>
              </div>
            </div>
          )) : <p className="pt-16 text-center text-subhead text-charcoal-60">The queue is clear.</p>}
        </div>
      )}
    </>
  );
}
