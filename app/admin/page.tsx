"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, errText } from "@/lib/supabase";
import { Flag } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs } from "@/components/tabs";
import { NavBar, Button, Empty } from "@/components/ui";

type Tab = "reports";
interface AdminReport {
  id: string; reason: string; details: string | null; status: string; created_at: string;
  subject: { id: string; name: string; username: string | null }; reporter: string;
}

export default function Admin() {
  const { showToast, mode, me } = useApp();
  const [tab, setTab] = useState<Tab>("reports");
  const [reports, setReports] = useState<AdminReport[]>([]);
  const sb = getSupabase();

  const load = useCallback(async () => {
    if (mode !== "live") return;
    const { data, error } = await sb!.rpc("admin_reports");
    if (error) return showToast(errText(error));
    setReports((data ?? []) as AdminReport[]);
  }, [mode, sb, showToast]);
  useEffect(() => { load(); }, [load]);

  if (mode === "live" && !me.isAdmin) return <><NavBar title="Admin" /><Empty icon={<Flag className="h-6 w-6" />} title="Admins only" text="This area is for the fittte review team." /></>;

  const resolve = async (id: string, status: "actioned" | "dismissed") => {
    const { error } = await sb!.from("reports").update({ status }).eq("id", id);
    if (error) return showToast(errText(error));
    load();
  };

  return (
    <>
      <NavBar title="Admin" />
      <div className="mx-4"><Tabs id="admin" label="Admin" value={tab} onChange={setTab} options={[
        { value: "reports", label: `Reports${reports.length ? ` (${reports.length})` : ""}` },
      ]} /></div>
      <div role="tabpanel" id={`admin-panel-${tab}`} aria-labelledby={`admin-tab-${tab}`}>

      {tab !== "reports" ? null : (
        <div className="flex flex-col gap-3 px-4 pt-4">
          {!reports.length && <p className="text-subhead text-charcoal-60">No open reports.</p>}
          {reports.map((r) => (
            <article key={r.id} className="rounded-[20px] border border-line p-4">
              <p className="text-footnote text-charcoal-60">{new Date(r.created_at).toLocaleString()} · from {r.reporter}</p>
              <p className="mt-1 text-headline font-semibold">{r.reason}</p>
              <p className="text-subhead">About <Link className="underline underline-offset-4" href={`/@${r.subject.username ?? r.subject.id}`}>{r.subject.name}</Link></p>
              {r.details && <p className="mt-1 text-subhead text-charcoal-60">{r.details}</p>}
              <div className="mt-3 flex gap-2">
                {["Completion overdue","Booking support"].includes(r.reason) && (["completed","refunded"] as const).map(target => <Button key={target} variant="tinted" onClick={async () => {
                  if (!confirm(target === "completed" ? "Release this booking payment to the partner?" : "Refund this booking to the client?")) return;
                  const { error } = await sb!.rpc("resolve_booking_case", {p_report:r.id,p_target:target});
                  if (error) showToast(errText(error)); else await load();
                }}>{target === "completed" ? "Release payment" : "Refund"}</Button>)}
                <Button variant="tinted" className="flex-1" onClick={() => resolve(r.id, "dismissed")}>Dismiss</Button>
                <Button className="flex-1" onClick={() => resolve(r.id, "actioned")}>Mark handled</Button>
              </div>
            </article>
          ))}
        </div>
      )}
      </div>
    </>
  );
}
