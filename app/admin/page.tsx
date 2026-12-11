"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, errText } from "@/lib/supabase";
import { Attachment, Flag } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs } from "@/components/tabs";
import { dollars, category } from "@/lib/categories";
import { NavBar, Button, Empty } from "@/components/ui";
import { STATUS_LABEL } from "@/components/campaign-card";
import { storyText } from "@/components/rich-editor";
import { browseServices, type Service } from "@/lib/services-api";

type Tab = "services" | "campaigns" | "reports";
interface AdminCampaign {
  id: string; title: string; category: string; description: string; goal_cents: number; raised_cents: number; status: string;
  college: string; created_at: string; school_email: string | null; reports: number;
  documents: { path: string; name: string }[];
  student: { id: string; name: string; username: string | null };
}
interface AdminReport {
  id: string; reason: string; details: string | null; status: string; created_at: string; campaign_id: string | null; campaign_title: string | null;
  subject: { id: string; name: string; username: string | null }; reporter: string;
}

export default function Admin() {
  const { showToast, mode, me, campaigns, refresh } = useApp();
  const [tab, setTab] = useState<Tab>("services");
  const [items, setItems] = useState<AdminCampaign[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const sb = getSupabase();

  const load = useCallback(async () => {
    if (mode !== "live") {
      setItems(campaigns.map((c) => ({ id: c.id, title: c.title, category: c.category, description: c.description, goal_cents: c.goalCents, raised_cents: c.raisedCents, status: c.status, college: c.college, created_at: c.createdAt, school_email: `${c.student.username}@school.edu`, reports: 0, documents: [], student: { id: c.student.id, name: c.student.name, username: c.student.username } })));
      return;
    }
    const [a, r] = await Promise.all([sb!.rpc("admin_campaigns"), sb!.rpc("admin_reports")]);
    if (a.error) return showToast(errText(a.error));
    setItems((a.data ?? []) as AdminCampaign[]);
    setReports((r.data ?? []) as AdminReport[]);
  }, [mode, sb, showToast, campaigns]);
  useEffect(() => { load(); }, [load]);

  if (mode === "live" && !me.isAdmin) return <><NavBar title="Admin" /><Empty icon={<Flag className="h-6 w-6" />} title="Admins only" text="This area is for the Rent a College Student review team." /></>;

  const setStatus = async (id: string, status: "active" | "rejected" | "closed") => {
    if (mode !== "live") { showToast("Preview only"); return; }
    const { error } = await sb!.rpc("admin_set_campaign", { p_id: id, p_status: status, p_note: notes[id] ?? "" });
    if (error) return showToast(errText(error));
    showToast(status === "active" ? "Approved" : status === "rejected" ? "Sent back with note" : "Campaign closed");
    load(); refresh();
  };
  const openDoc = async (path: string) => {
    const { data, error } = await sb!.storage.from("campaign-docs").createSignedUrl(path, 60);
    if (error) return showToast(errText(error));
    window.open(data.signedUrl, "_blank", "noopener");
  };
  const resolve = async (id: string, status: "actioned" | "dismissed") => {
    const { error } = await sb!.from("reports").update({ status }).eq("id", id);
    if (error) return showToast(errText(error));
    load();
  };

  const pending = items.filter((c) => c.status === "pending");
  const live = items.filter((c) => c.status === "active");

  return (
    <>
      <NavBar title="Admin" />
      <div className="mx-4"><Tabs id="admin" label="Admin" value={tab} onChange={setTab} options={[
        { value: "services", label: "Services" },
        { value: "campaigns", label: `Review${pending.length ? ` (${pending.length})` : ""}` },
        { value: "reports", label: `Reports${reports.length ? ` (${reports.length})` : ""}` },
      ]} /></div>
      <div role="tabpanel" id={`admin-panel-${tab}`} aria-labelledby={`admin-tab-${tab}`}>

      {tab === "services" ? <ServiceReview /> : tab === "campaigns" ? (
        <div className="flex flex-col gap-3 px-4 pt-4">
          {!pending.length && <p className="text-subhead text-charcoal-60">No campaigns waiting for review.</p>}
          {pending.map((c) => (
            <article key={c.id} className="rounded-[20px] border border-line p-4">
              <p className="text-footnote text-charcoal-60">{category(c.category as never).name} · {dollars(c.goal_cents)} goal · {new Date(c.created_at).toLocaleDateString()}</p>
              <Link href={`/campaign/${c.id}`} className="mt-1 block text-headline font-semibold underline-offset-4 hover:underline">{c.title}</Link>
              <p className="mt-1 text-subhead">{c.student.name}{c.student.username ? ` (@${c.student.username})` : ""}{c.college ? ` · ${c.college}` : ""}</p>
              <p className="text-footnote text-charcoal-60">School email: {c.school_email ?? "none"}</p>
              <p className="mt-2 line-clamp-4 text-subhead">{storyText(c.description)}</p>
              {c.documents.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {c.documents.map((d) => (
                    <button key={d.path} onClick={() => openDoc(d.path)} className="flex items-center gap-2 text-left text-subhead underline underline-offset-4"><Attachment className="h-5 w-5" />{d.name}</button>
                  ))}
                </div>
              )}
              <textarea value={notes[c.id] ?? ""} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} rows={2} placeholder="Note to the student (shown if sent back)"
                className="mt-3 w-full resize-none rounded-[20px] border border-line p-3 text-subhead outline-none" />
              <div className="mt-2 flex gap-2">
                <Button variant="tinted" className="flex-1" onClick={() => setStatus(c.id, "rejected")}>Send back</Button>
                <Button className="flex-1" onClick={() => setStatus(c.id, "active")}>Approve</Button>
              </div>
            </article>
          ))}

          <h2 className="mt-4 text-title3 font-semibold">Live campaigns</h2>
          {live.map((c) => (
            <div key={c.id} className="flex items-center gap-3 rounded-[20px] border border-line p-4">
              <div className="min-w-0 flex-1">
                <Link href={`/campaign/${c.id}`} className="line-clamp-2 text-body font-semibold">{c.title}</Link>
                <p className="mt-0.5 text-subhead">{c.student.name}{c.student.username ? ` (@${c.student.username})` : ""}</p>
                <p className="text-footnote text-charcoal-60">{dollars(c.raised_cents)} of {dollars(c.goal_cents)}{c.reports ? ` · ${c.reports} open reports` : ""} · {STATUS_LABEL[c.status as "active"]}</p>
              </div>
              <Button variant="tinted" onClick={() => { if (confirm(`Close “${c.title}” by ${c.student.name}? It stops taking donations right away.`)) setStatus(c.id, "closed"); }}>Close</Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3 px-4 pt-4">
          {!reports.length && <p className="text-subhead text-charcoal-60">No open reports.</p>}
          {reports.map((r) => (
            <article key={r.id} className="rounded-[20px] border border-line p-4">
              <p className="text-footnote text-charcoal-60">{new Date(r.created_at).toLocaleString()} · from {r.reporter}</p>
              <p className="mt-1 text-headline font-semibold">{r.reason}</p>
              <p className="text-subhead">About <Link className="underline underline-offset-4" href={`/u/${r.subject.username ?? r.subject.id}`}>{r.subject.name}</Link>
                {r.campaign_id && <> · <Link className="underline underline-offset-4" href={`/campaign/${r.campaign_id}`}>{r.campaign_title}</Link></>}</p>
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
      {!items.length && <p className="text-subhead text-charcoal-60">No services waiting for review. Services listed under Other show up here.</p>}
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
