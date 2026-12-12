"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, errText } from "@/lib/supabase";
import { Flag } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs } from "@/components/tabs";
import { NavBar, Button, Empty } from "@/components/ui";
import { browseServices, type Service } from "@/lib/services-api";

type Tab = "services" | "reports";
interface AdminReport {
  id: string; reason: string; details: string | null; status: string; created_at: string;
  subject: { id: string; name: string; username: string | null }; reporter: string;
}

export default function Admin() {
  const { showToast, mode, me } = useApp();
  const [tab, setTab] = useState<Tab>("services");
  const [reports, setReports] = useState<AdminReport[]>([]);
  const sb = getSupabase();

  const load = useCallback(async () => {
    if (mode !== "live") return;
    const { data, error } = await sb!.rpc("admin_reports");
    if (error) return showToast(errText(error));
    setReports((data ?? []) as AdminReport[]);
  }, [mode, sb, showToast]);
  useEffect(() => { load(); }, [load]);

  if (mode === "live" && !me.isAdmin) return <><NavBar title="Admin" /><Empty icon={<Flag className="h-6 w-6" />} title="Admins only" text="This area is for the Rent a College Student review team." /></>;

  const resolve = async (id: string, status: "actioned" | "dismissed") => {
    const { error } = await sb!.from("reports").update({ status }).eq("id", id);
    if (error) return showToast(errText(error));
    load();
  };

  return (
    <>
      <NavBar title="Admin" />
      <div className="mx-4"><Tabs id="admin" label="Admin" value={tab} onChange={setTab} options={[
        { value: "services", label: "Services" },
        { value: "reports", label: `Reports${reports.length ? ` (${reports.length})` : ""}` },
      ]} /></div>
      <div role="tabpanel" id={`admin-panel-${tab}`} aria-labelledby={`admin-tab-${tab}`}>

      {tab === "services" ? <ServiceReview /> : (
        <div className="flex flex-col gap-3 px-4 pt-4">
          {!reports.length && <p className="text-subhead text-charcoal-60">No open reports.</p>}
          {reports.map((r) => (
            <article key={r.id} className="rounded-[20px] border border-line p-4">
              <p className="text-footnote text-charcoal-60">{new Date(r.created_at).toLocaleString()} · from {r.reporter}</p>
              <p className="mt-1 text-headline font-semibold">{r.reason}</p>
              <p className="text-subhead">About <Link className="underline underline-offset-4" href={`/@${r.subject.username ?? r.subject.id}`}>{r.subject.name}</Link></p>
              {r.details && <p className="mt-1 text-subhead text-charcoal-60">{r.details}</p>}
              <div className="mt-3 flex gap-2">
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

function ServiceReview() {
  const { showToast } = useApp();
  const [items, setItems] = useState<Service[] | null>(null);
  const load = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) { setItems((await browseServices()).filter((x) => x.status === "review")); return; }
    const { data, error } = await sb.rpc("admin_review_services");
    if (error) { showToast(errText(error)); setItems([]); return; }
    setItems(((data as Record<string, unknown>[]) ?? []).map((r) => ({ ...r, id: String(r.id) }) as unknown as Service));
  }, [showToast]);
  useEffect(() => { load(); }, [load]);
  const decide = async (id: string, approve: boolean) => {
    const sb = getSupabase();
    if (sb) { const { error } = await sb.rpc("admin_decide_service", { p_service: id, p_approve: approve, p_note: null }); if (error) { showToast(errText(error)); return; } }
    showToast(approve ? "Approved" : "Removed"); setItems((l) => l?.filter((x) => x.id !== id) ?? null);
  };
  if (items === null) return <p className="px-4 pt-4 text-subhead text-charcoal-60">Loading…</p>;
  return (
    <div className="flex flex-col gap-3 px-4 pt-4">
      {!items.length && <p className="text-subhead text-charcoal-60">No services waiting for review. Services with a subcategory the student added show up here.</p>}
      {items.map((s) => (
        <div key={s.id} className="rounded-[20px] border border-line p-4">
          <h3 className="text-headline font-semibold">{s.title}</h3>
          <p className="mt-1 whitespace-pre-line text-body text-charcoal-60">{s.description}</p>
          <div className="mt-3 flex gap-2">
            <Button className="flex-1" onClick={() => decide(s.id, true)}>Approve</Button>
            <Button variant="tinted" className="flex-1" onClick={() => decide(s.id, false)}>Remove</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
