"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ChevronDown } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES, dollars } from "@/lib/categories";
import { Button } from "@/components/ui";
import { STATUS_LABEL } from "@/components/campaign-card";
import { RichEditor } from "@/components/rich-editor";
import { PhotoManager } from "@/components/photo-manager";
import type { CategoryId } from "@/lib/types";

export default function EditPage() {
  return <Suspense><Editor /></Suspense>;
}

const MIN_STORY = 50;

function Editor() {
  const router = useRouter();
  const id = useSearchParams().get("id") ?? undefined;
  const { me, myCampaigns, saveCampaign, setCampaignStatus, uploadPhoto, signedIn, loading, showToast } = useApp();
  const existing = id ? myCampaigns.find((c) => c.id === id) : undefined;

  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<CategoryId | "">("");
  const [goal, setGoal] = useState("");
  const [college, setCollege] = useState("");
  const [location, setLocation] = useState("");
  const [story, setStory] = useState("");
  const [storyLen, setStoryLen] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [accurate, setAccurate] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);
  const idRef = useRef(id);
  const [autoState, setAutoState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    if (loaded.current || loading) return;
    if (existing) {
      setTitle(existing.title); setCat(existing.category); setGoal(String(existing.goalCents / 100));
      setStory(existing.description); setPhotos([existing.coverUrl, ...existing.photos].filter((u): u is string => Boolean(u)));
      setCollege(existing.college || me.college || ""); setLocation(existing.location ?? "");
    } else setCollege(me.college ?? "");
    loaded.current = true;
  }, [existing, loading, me.college]);

  useEffect(() => { if (!loading && (!signedIn || !me.student)) router.replace("/fundraise"); }, [loading, signedIn, me.student, router]);

  const goalCents = Math.round(parseFloat(goal || "0") * 100);
  const live = existing?.status === "active";
  const problems = [
    title.trim().length < 8 && "Add a campaign title of at least 8 characters",
    !cat && "Select a category",
    !location.trim() && "Add your location",
    !(goalCents >= 1000) && "Set a goal of at least $10",
    goalCents > 5000000 && "Goals can be up to $50,000",
    !college.trim() && "Add your college in Settings first",
    storyLen < MIN_STORY && `Tell your story in at least ${MIN_STORY} characters`,
    !live && !accurate && "Confirm that the information is accurate",
    !live && !agree && "Agree to the Fundraising Guidelines and Terms",
  ].filter(Boolean) as string[];

  const input = () => ({
    title, category: (cat || "food") as CategoryId, description: story, goalCents: Math.min(Math.max(goalCents, 1000), 5000000),
    coverUrl: photos[0] ?? null, photos: photos.slice(1), college, location,
  });
  const canAutosave = !existing || existing.status === "draft";

  // Autosave drafts while typing.
  useEffect(() => {
    if (!loaded.current || busy || !canAutosave || title.trim().length < 8) return;
    const t = setTimeout(async () => {
      setAutoState("saving");
      const savedId = await saveCampaign(input(), { id: idRef.current, submit: false });
      if (savedId && !idRef.current) { idRef.current = savedId; window.history.replaceState(null, "", `/fundraise/edit?id=${savedId}`); }
      setAutoState(savedId ? "saved" : "idle");
    }, 1500);
    return () => clearTimeout(t);
  }, [title, cat, goal, location, story, photos]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (submit: boolean) => {
    if (submit && problems.length) { showToast(problems[0]); return; }
    if (!submit && title.trim().length < 8) { showToast("Add a title of at least 8 characters to save a draft"); return; }
    setBusy(true);
    const savedId = await saveCampaign(input(), { id: idRef.current, submit });
    setBusy(false);
    if (!savedId) return;
    if (submit) { showToast(live ? "Changes saved" : "Submitted for review"); router.push(`/campaign/${savedId}`); }
    else { showToast("Draft saved"); router.push("/fundraise"); }
  };

  return (
    <div className="pb-[calc(32px+var(--safe-bottom))]">
      <div className="flex items-center gap-3 px-4 pb-1 pt-0.5">
        <h1 className="flex-1 text-largetitle font-bold">{existing ? "Edit campaign" : "New campaign"}</h1>
        {existing && <span className="rounded-full border border-line px-3 py-1 text-footnote">{STATUS_LABEL[existing.status]}</span>}
      </div>
      {existing?.status === "rejected" && existing.reviewNote && (
        <div className="mx-4 mt-3 rounded-[20px] border border-line p-4 text-subhead"><span className="font-semibold">Reviewer note: </span>{existing.reviewNote}</div>
      )}

      <Step n={1} title="About">
        <Field label="Campaign title">
          <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 90))} placeholder="Enter a campaign title"
            className="h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" />
        </Field>
        <Field label="Category">
          <span className="relative block">
            <select value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}
              className={clsx("h-[46px] w-full appearance-none rounded-full border border-line bg-cream pl-4 pr-11 text-body outline-none", !cat && "text-charcoal-60")}>
              <option value="" disabled>Select a category</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
          </span>
        </Field>
        <Field label="Location">
          <input value={location} onChange={(e) => setLocation(e.target.value.slice(0, 80))} placeholder="City, state"
            className="h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" />
        </Field>
        <Field label="Fundraising goal" hint={goalCents >= 1000 ? `Asking for ${dollars(goalCents)}. Ask for what the need actually costs.` : undefined}>
          <input inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Enter an amount ($)"
            className="h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" />
        </Field>
      </Step>

      <Step n={2} title="Story" bare>
        <Field hint={`${storyLen} characters${storyLen < MIN_STORY ? ` (at least ${MIN_STORY})` : ""}. Explain what you need help with, why you need support now, and how the funds will be used.`}>
          <RichEditor value={story} onChange={setStory} onTextLength={setStoryLen} upload={uploadPhoto}
            placeholder="Explain what you need help with, why you need support, and how the funds will be used." />
        </Field>
      </Step>

      <Step n={3} title="Photos">
        <PhotoManager photos={photos} onChange={setPhotos} upload={uploadPhoto} />
      </Step>

      <Step n={4} title="Review">
        <h3 className="text-title3 font-semibold">Review your campaign</h3>
        <p className="-mt-3 text-subhead text-charcoal-60">Preview your campaign and make sure everything is accurate before submitting.</p>
        {!live && (
          <div className="-my-2 flex flex-col">
            <Check checked={accurate} onChange={setAccurate}>I confirm that the information provided is accurate and that the funds will be used for the stated purpose.</Check>
            <Check checked={agree} onChange={setAgree}>
              I agree to the <Link href="/legal/guidelines" className="underline underline-offset-2">Fundraising Guidelines</Link> and <Link href="/legal/terms" className="underline underline-offset-2">Terms of Service</Link>.
            </Check>
          </div>
        )}
        <div>
          <Button className="w-full" onClick={() => save(true)} disabled={busy || (!live && (!accurate || !agree))}>
            {live ? "Save changes" : existing?.status === "pending" ? "Update submission" : "Submit campaign"}
          </Button>
          {!live && <Button variant="tinted" className="mt-2 w-full" onClick={() => save(false)} disabled={busy}>Save draft and exit</Button>}
          <p className="mt-3 text-center text-footnote text-charcoal-60">{live ? "Changes appear on your campaign right away." : "Your campaign will be reviewed before publication."}
            {canAutosave && autoState !== "idle" && <><br />{autoState === "saving" ? "Saving draft…" : "Draft saved automatically"}</>}</p>
          {existing && existing.status !== "closed" && (
            <button className="mt-1 h-[46px] w-full text-body text-[#D92D20]" onClick={async () => {
              if (!confirm(live ? "Close this campaign? It stops accepting donations." : "Withdraw this campaign?")) return;
              await setCampaignStatus(existing.id, "closed"); showToast("Campaign closed"); router.push("/fundraise");
            }}>{live ? "Close campaign" : "Withdraw campaign"}</button>
          )}
        </div>
      </Step>

      <section className="mt-8 px-4">
        <h2 className="text-title3 font-semibold">Submission rules</h2>
        <ul className="mt-2.5 flex list-disc flex-col gap-1.5 pl-5 text-subhead text-charcoal-60">
          <li>Raise money only for an essential need you&apos;re facing now, like food, housing, books or transportation.</li>
          <li>Ask for what the need actually costs, and describe how the money will be used.</li>
          <li>Use your own photos. Don&apos;t show documents, account numbers, addresses or other people without their permission.</li>
          <li>Don&apos;t ask for money outside Fellowsheap or share payment app handles.</li>
          <li>Post updates so supporters see your progress. Campaigns that mislead donors are removed.</li>
        </ul>
      </section>
    </div>
  );
}

function Step({ n, title, bare, children }: { n: number; title: string; bare?: boolean; children: React.ReactNode }) {
  return (
    <section className="mt-7 px-4">
      <h2 className="mb-3 text-[22px] font-bold leading-7">{String(n).padStart(2, "0")}. {title}</h2>
      <div className={bare ? "flex flex-col gap-5" : "flex flex-col gap-5 rounded-[20px] border border-line p-4"}>{children}</div>
    </section>
  );
}

function Field({ label, hint, children }: { label?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      {label && <p className="mb-2 text-body font-semibold">{label}</p>}
      {children}
      {hint && <p className="mt-1.5 text-footnote text-charcoal-60">{hint}</p>}
    </div>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-2 text-body">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className={clsx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border", checked ? "border-forest bg-forest text-cream" : "border-line")} aria-hidden>
        {checked && <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </span>
      <span>{children}</span>
    </label>
  );
}
