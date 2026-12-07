"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ChevronLeft, ImageAdd, Attachment, X } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES, dollars } from "@/lib/categories";
import { Button } from "@/components/ui";
import { Cover, STATUS_LABEL } from "@/components/campaign-card";
import type { CategoryId } from "@/lib/types";

export default function EditPage() {
  return <Suspense><Editor /></Suspense>;
}

const MIN_DESC = 50;

function Editor() {
  const router = useRouter();
  const search = useSearchParams();
  const id = search.get("id") ?? undefined;
  const { me, myCampaigns, saveCampaign, setCampaignStatus, uploadPhoto, uploadDocument, signedIn, loading, showToast } = useApp();
  const existing = id ? myCampaigns.find((c) => c.id === id) : undefined;

  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<CategoryId>("food");
  const [goal, setGoal] = useState("");
  const [college, setCollege] = useState("");
  const [desc, setDesc] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [docs, setDocs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const loaded = useRef(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loaded.current || loading) return;
    if (existing) {
      setTitle(existing.title); setCat(existing.category); setGoal(String(existing.goalCents / 100)); setCollege(existing.college);
      setDesc(existing.description); setCover(existing.coverUrl); setPhotos(existing.photos);
    } else setCollege(me.college ?? "");
    loaded.current = true;
  }, [existing, loading, me.college]);

  useEffect(() => { if (!loading && (!signedIn || !me.student)) router.replace("/fundraise"); }, [loading, signedIn, me.student, router]);

  const goalCents = Math.round(parseFloat(goal || "0") * 100);
  const problems = [
    title.trim().length < 8 && "Add a title of at least 8 characters",
    !(goalCents >= 1000) && "Set a goal of at least $10",
    goalCents > 5000000 && "Goals can be up to $50,000",
    !college.trim() && "Add your college",
    desc.trim().length < MIN_DESC && `Describe the need in at least ${MIN_DESC} characters`,
  ].filter(Boolean) as string[];

  const input = { title, category: cat, description: desc, goalCents, coverUrl: cover, photos, college };

  const save = async (submit: boolean) => {
    if (submit && problems.length) { showToast(problems[0]); return; }
    if (!submit && title.trim().length < 8) { showToast("Add a title of at least 8 characters to save a draft"); return; }
    setBusy(true);
    const savedId = await saveCampaign({ ...input, goalCents: Math.min(Math.max(goalCents, 1000), 5000000) }, { id, submit });
    setBusy(false);
    if (!savedId) return;
    if (submit) { showToast(existing?.status === "active" ? "Changes saved" : "Submitted for review"); router.push(`/campaign/${savedId}`); }
    else { showToast("Draft saved"); if (!id) router.replace(`/fundraise/edit?id=${savedId}`); }
  };

  const pick = async (files: FileList | null, target: "cover" | "photos") => {
    if (!files?.length) return;
    setUploading(true);
    for (const f of Array.from(files).slice(0, target === "cover" ? 1 : 8 - photos.length)) {
      const url = await uploadPhoto(f);
      if (url) target === "cover" ? setCover(url) : setPhotos((p) => [...p, url].slice(0, 8));
    }
    setUploading(false);
  };
  const attach = async (files: FileList | null) => {
    if (!files?.length || !id) return;
    setUploading(true);
    for (const f of Array.from(files).slice(0, 5)) if (await uploadDocument(id, f)) setDocs((d) => [...d, f.name]);
    setUploading(false);
  };

  const live = existing?.status === "active";
  return (
    <div className="pb-[calc(32px+var(--safe-bottom))]">
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-cream px-2 pb-2 pt-[calc(8px+var(--safe-top))]">
        <Link href="/fundraise" aria-label="Back" className="grid h-[46px] w-[46px] place-items-center text-forest"><ChevronLeft className="h-6 w-6" /></Link>
        <h1 className="flex-1 text-headline font-semibold">{existing ? "Edit campaign" : "New campaign"}</h1>
        {existing && <span className="mr-2 rounded-full border border-line px-3 py-1 text-footnote">{STATUS_LABEL[existing.status]}</span>}
      </div>

      {existing?.status === "rejected" && existing.reviewNote && (
        <div className="mx-4 mt-4 rounded-[20px] border border-line p-4 text-subhead"><span className="font-semibold">Reviewer note: </span>{existing.reviewNote}</div>
      )}

      <div className="flex flex-col gap-6 px-4 pt-4">
        <Field label="Cover photo" hint="A clear photo helps people connect. Avoid showing documents, addresses or other people's faces.">
          <button onClick={() => coverInput.current?.click()} className="relative block aspect-[4/3] w-full overflow-hidden rounded-[20px] border border-line">
            {cover
              ? <Cover campaign={{ id: id ?? "new", coverUrl: cover, category: cat, title }} className="h-full w-full" />
              : <span className="grid h-full w-full place-items-center text-charcoal-60"><span className="flex flex-col items-center gap-2"><ImageAdd className="h-8 w-8" /><span className="text-body">Add a cover photo</span></span></span>}
          </button>
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files, "cover"); e.target.value = ""; }} />
          {cover && <button onClick={() => setCover(null)} className="mt-2 text-subhead text-charcoal-60 underline underline-offset-4">Remove cover</button>}
        </Field>

        <Field label="More photos (optional)">
          <div className="grid grid-cols-4 gap-2">
            {photos.map((p, i) => (
              <div key={p + i} className="relative aspect-square overflow-hidden rounded-[14px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                <button onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full border border-line bg-cream"><X className="h-4 w-4" /></button>
              </div>
            ))}
            {photos.length < 8 && (
              <button onClick={() => photoInput.current?.click()} className="grid aspect-square place-items-center rounded-[14px] border border-line text-charcoal-60" aria-label="Add photos"><ImageAdd className="h-6 w-6" /></button>
            )}
          </div>
          <input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={(e) => { pick(e.target.files, "photos"); e.target.value = ""; }} />
        </Field>

        <Field label="Title">
          <Input value={title} onChange={(v) => setTitle(v.slice(0, 90))} placeholder="Help me afford groceries this month" />
        </Field>

        <Field label="Category">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(({ id: cid, name, Icon }) => (
              <button key={cid} onClick={() => setCat(cid)} aria-pressed={cat === cid}
                className={clsx("inline-flex h-[46px] items-center gap-1.5 rounded-full border px-4 text-body", cat === cid ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
                <Icon className="h-5 w-5" />{name}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Goal" hint={goalCents >= 1000 ? `Asking for ${dollars(goalCents)}. Ask for what you need, it builds trust.` : "Ask for what the need actually costs."}>
          <label className="flex h-[46px] items-center gap-1 rounded-full border border-line px-4">
            <span className="text-body text-charcoal-60">$</span>
            <input inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^\d.]/g, ""))} placeholder="200"
              className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Goal in dollars" />
          </label>
        </Field>

        <Field label="College">
          <Input value={college} onChange={(v) => setCollege(v.slice(0, 120))} placeholder="Valencia College" />
        </Field>

        <Field label="Describe the need" hint={`${desc.trim().length} characters${desc.trim().length < MIN_DESC ? ` (at least ${MIN_DESC})` : ""}. Say what the money covers, why you need help now, and how it supports your studies.`}>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 5000))} rows={8}
            placeholder="I'm a second-year nursing student working part time. My hours were cut this month and…"
            className="w-full resize-none rounded-[20px] border border-line p-4 text-body outline-none placeholder:text-charcoal-60" />
        </Field>

        <Field label="Supporting documents (private)" hint="Optional: a rent notice, bill or class schedule. Only the Fellowsheap review team can see these. Never shown on your campaign.">
          {id ? (
            <>
              {docs.map((d) => <p key={d} className="mb-1.5 flex items-center gap-2 text-subhead"><Attachment className="h-5 w-5" />{d}</p>)}
              <Button variant="tinted" className="w-full" onClick={() => docInput.current?.click()} disabled={uploading}><Attachment className="h-6 w-6" />Attach a document</Button>
              <input ref={docInput} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { attach(e.target.files); e.target.value = ""; }} />
            </>
          ) : <p className="text-subhead text-charcoal-60">Save a draft first, then attach documents here.</p>}
        </Field>

        {uploading && <p className="text-subhead text-charcoal-60" role="status">Uploading…</p>}

        <div className="flex flex-col gap-2">
          <Button onClick={() => save(true)} disabled={busy || uploading}>{live ? "Save changes" : existing?.status === "pending" ? "Update submission" : "Submit for review"}</Button>
          {!live && <Button variant="tinted" onClick={() => save(false)} disabled={busy || uploading}>Save draft</Button>}
          {existing && existing.status !== "closed" && (
            <Button variant="plain" className="text-[#D92D20]" onClick={async () => {
              if (!confirm(live ? "Close this campaign? It stops accepting donations." : "Withdraw this campaign?")) return;
              await setCampaignStatus(existing.id, "closed"); showToast("Campaign closed"); router.push("/fundraise");
            }}>{live ? "Close campaign" : "Withdraw"}</Button>
          )}
        </div>
        {!live && <p className="text-footnote text-charcoal-60">Submitted campaigns are reviewed before going live, usually within a day. You&apos;ll see the status on your Fundraise page.</p>}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-headline font-semibold">{label}</h2>
      {children}
      {hint && <p className="mt-1.5 text-footnote text-charcoal-60">{hint}</p>}
    </section>
  );
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex h-[46px] items-center rounded-full border border-line px-4">
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" />
    </label>
  );
}
