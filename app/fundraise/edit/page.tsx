"use client";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ChevronDown, Check as Tick } from "@/components/hi";
import { useApp } from "@/lib/store";
import { CATEGORIES, dollars } from "@/lib/categories";
import { Button } from "@/components/ui";
import { StatusPill } from "@/components/campaign-card";
import { RichEditor, storyText } from "@/components/rich-editor";
import { PhotoManager } from "@/components/photo-manager";
import { Story } from "@/components/story";
import { posStyle } from "@/lib/photo";
import { CheckDraw } from "@/components/motion";
import { LocationPicker } from "@/components/location-picker";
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
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(0);
  const loaded = useRef(false);
  const idRef = useRef(id);
  const [autoState, setAutoState] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    if (loaded.current || loading) return;
    if (existing) {
      setTitle(existing.title); setCat(existing.category); setGoal(String(existing.goalCents / 100));
      setStory(existing.description); setStoryLen(storyText(existing.description).length); setPhotos([existing.coverUrl, ...existing.photos].filter((u): u is string => Boolean(u)));
      setCollege(existing.college || me.college || ""); setLocation(existing.location ?? ""); setStep(1); setSeen(1);
    } else setCollege(me.college ?? "");
    loaded.current = true;
  }, [existing, loading, me.college]);

  useEffect(() => { if (!loading && (!signedIn || !me.student)) router.replace("/fundraise"); }, [loading, signedIn, me.student, router]);

  const goalCents = Math.round(parseFloat(goal || "0") * 100);
  const live = existing?.status === "active";
  const problems = [
    title.trim().length < 8 && "Add a campaign title of at least 8 characters",
    !cat && "Select a category",
    !/,/.test(location) && "Add your city and state or country",
    !(goalCents >= 1000) && "Set a goal of at least $10",
    goalCents > 5000000 && "Goals can be up to $50,000",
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

  const STEPS = ["Rules", "About", "Story", "Photos", "Preview"] as const;
  const stepProblem = (n: number) => [
    null,
    title.trim().length < 8 ? "Give your campaign a title of at least 8 characters" : !cat ? "Choose what kind of need it is" : !/,/.test(location) ? "Add your city and state or country" : !(goalCents >= 1000) ? "Set a goal of at least $10" : goalCents > 5000000 ? "Goals can be up to $50,000" : null,
    storyLen < MIN_STORY ? `Tell your story in at least ${MIN_STORY} characters` : null,
    null, null,
  ][n];
  const done = (i: number) => i === 0 ? seen > 0 : i === 3 ? photos.length > 0 : i === 4 ? accurate && agree && !problems.length : !stepProblem(i);
  const next = () => { setStep((n) => { const m = Math.min(4, n + 1); setSeen((v) => Math.max(v, m)); return m; }); window.scrollTo(0, 0); };
  const back = () => { setStep((n) => Math.max(0, n - 1)); window.scrollTo(0, 0); };
  const input46 = "h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60";

  return (
    <div className="pb-[calc(32px+var(--safe-bottom))]">
      <div className="flex items-center gap-3 px-4 pb-1 pt-0.5">
        <h1 className="flex-1 text-largetitle font-bold">{existing ? "Edit campaign" : "New campaign"}</h1>
        {existing && <StatusPill status={existing.status} />}
      </div>

      <div className="lg:mt-6 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-x-10">
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-6 lg:mt-0 lg:flex-col lg:overflow-visible" role="tablist" aria-orientation="horizontal">
        {STEPS.map((label, i) => (
          <button key={label} role="tab" aria-selected={step === i}
            onClick={() => { setStep(i); setSeen((v) => Math.max(v, i)); window.scrollTo(0, 0); }}
            className={clsx("flex h-[46px] shrink-0 items-center rounded-full border px-4 text-body lg:w-full",
              step === i ? "border-line bg-line text-forest" : done(i) ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
            <span className="flex items-center gap-1.5">
              {done(i) ? <CheckDraw /> : null}
              {label}
            </span>
          </button>
        ))}
      </div>

      <div className="min-w-0 lg:max-w-[640px]">
      {existing?.status === "rejected" && existing.reviewNote && (
        <div className="mx-4 mt-4 lg:mt-0 rounded-[20px] border border-line p-4 text-subhead"><span className="font-semibold">Reviewer note: </span>{existing.reviewNote}</div>
      )}

      <div className="mt-6 flex flex-col gap-6 px-4 lg:mt-0">
        {step === 0 && (
          <div>
            <h2 className="text-title2 font-bold">Before you start</h2>
            <p className="mt-1 text-subhead text-charcoal-60">Every campaign is reviewed before it goes live. Campaigns that follow these rules get approved faster.</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {[
                ["One essential need", "Food, housing, books, transportation and other needs you're facing now."],
                ["The real cost", "Ask for what it costs and say how you'll use the money."],
                ["Your own photos", "No documents, account numbers, addresses or other people without permission."],
                ["Only on Fellowsheap", "Don't ask for money elsewhere or share payment app handles."],
                ["Keep donors posted", "Post updates on your progress. Misleading campaigns are removed."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3 rounded-[20px] border border-line p-4">
                  <Tick className="mt-0.5 h-5 w-5 shrink-0 text-money" />
                  <div><p className="text-body font-semibold">{t}</p><p className="mt-0.5 text-subhead text-charcoal-60">{d}</p></div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {step === 1 && (<>
          <Field label="Give your campaign a title" hint={title.trim().length < 8 ? `${title.trim().length} of at least 8 characters` : undefined}>
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 90))} placeholder="Enter a campaign title" className={input46} />
          </Field>
          <Field label="What kind of need is it?">
            <span className="relative block">
              <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}
                className={clsx("h-[46px] w-full appearance-none rounded-full border border-line bg-cream pl-4 pr-11 text-body outline-none", !cat && "text-charcoal-60")}>
                <option value="" disabled>Select a category</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
            </span>
          </Field>
          <Field label="Where are you based?">
            <LocationPicker value={location} onChange={setLocation} />
          </Field>
          <Field label="How much would you like to raise?" hint={goalCents >= 1000 ? `Asking for ${dollars(goalCents)}. Ask for what the need actually costs.` : undefined}>
            <input inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Enter an amount ($)" className={input46} />
          </Field>
        </>)}

        {step === 2 && (
          <Field label="Tell donors your story" hint={`${storyLen} characters${storyLen < MIN_STORY ? ` (at least ${MIN_STORY})` : ""}. Explain what you need help with, why you need support now, and how the funds will be used.`}>
            <RichEditor value={story} onChange={setStory} onTextLength={setStoryLen} upload={uploadPhoto}
              placeholder="Explain what you need help with, why you need support, and how the funds will be used." />
          </Field>
        )}

        {step === 3 && (
          <Field label="Add photos of your need">
            <PhotoManager photos={photos} onChange={setPhotos} upload={uploadPhoto} />
          </Field>
        )}

        {step === 4 && (<>
          <div>
            <h2 className="text-title2 font-bold">Preview your campaign</h2>
            <p className="mt-1 text-subhead text-charcoal-60">Make sure everything is accurate before submitting.</p>
          </div>
          {[1, 2].some((n) => stepProblem(n)) && (
            <div className="rounded-[20px] border border-forest p-4">
              <p className="text-headline font-semibold">Still needed</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {[1, 2].map((n) => stepProblem(n) && (
                  <li key={n}><button type="button" onClick={() => { setStep(n); window.scrollTo(0, 0); }} className="text-left text-subhead underline underline-offset-4">{stepProblem(n)}</button></li>
                ))}
              </ul>
            </div>
          )}
          <div className="rounded-[20px] border border-line p-4">
            {photos.length > 0 && (
              <div className="no-scrollbar -mx-4 mb-4 flex snap-x snap-mandatory gap-[10px] overflow-x-auto scroll-px-4 px-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {photos.map((u) => <img key={u} src={u} alt="" style={posStyle(u)} className={clsx("aspect-square shrink-0 snap-start rounded-[14px] object-cover", photos.length > 1 ? "w-[80%]" : "w-full")} />)}
              </div>
            )}
            <p className="text-subhead text-charcoal-60">{cat ? CATEGORIES.find((c) => c.id === cat)?.name : "No category"}</p>
            <h3 className="mt-1 text-title3 font-bold">{title || "Untitled campaign"}</h3>
            <p className="mt-1 text-subhead text-charcoal-60">{me.name}{location ? ` · ${location}` : ""}</p>
            <p className="mt-3 text-body"><span className="font-semibold">$0</span> <span className="text-charcoal-60">raised of {dollars(goalCents)}</span></p>
            <div className="mt-4 border-t border-line pt-4"><Story html={story} className="text-body leading-[24px]" /></div>
          </div>
          {!live && (
            <div className="-my-2 flex flex-col">
              <Check checked={accurate} onChange={setAccurate}>I confirm that the information provided is accurate and that the funds will be used for the stated purpose.</Check>
              <Check checked={agree} onChange={setAgree}>
                I agree to the <Link href="/legal/guidelines" className="underline underline-offset-2">Fundraising Guidelines</Link> and <Link href="/legal/terms" className="underline underline-offset-2">Terms of Service</Link>.
              </Check>
            </div>
          )}
        </>)}

        <div>
          {step < 4 ? (
            <div className="flex gap-2">
              {step > 0 && <Button variant="tinted" className="flex-1" onClick={back}>Back</Button>}
              <Button className="flex-1" onClick={next}>{step === 0 ? "Get started" : "Continue"}</Button>
            </div>
          ) : (<>
            <Button className="w-full" onClick={() => save(true)} disabled={busy || (!live && (!accurate || !agree))}>
              {live ? "Save changes" : existing?.status === "pending" ? "Update submission" : "Submit campaign"}
            </Button>
            <Button variant="tinted" className="mt-2 w-full" onClick={back}>Back</Button>
            <p className="mt-3 text-center text-footnote text-charcoal-60">{live ? "Changes appear on your campaign right away." : "Your campaign will be reviewed before publication."}</p>
          </>)}
          {canAutosave && step > 0 && (
            <p className="mt-3 text-center text-footnote text-charcoal-60">
              {autoState === "saving" ? "Saving draft…" : autoState === "saved" ? "Draft saved automatically" : "Your draft saves automatically"}
              {" · "}<button className="underline underline-offset-2" onClick={() => save(false)} disabled={busy}>Save and exit</button>
            </p>
          )}
          {existing && existing.status !== "closed" && step === 4 && (
            <button className="mt-1 h-[46px] w-full text-body text-[#D92D20]" onClick={async () => {
              if (!confirm(live ? "Close this campaign? It stops accepting donations." : "Withdraw this campaign?")) return;
              if (!(await setCampaignStatus(existing.id, "closed"))) return; showToast(live ? "Campaign closed" : "Campaign withdrawn"); router.push("/fundraise");
            }}>{live ? "Close campaign" : "Withdraw campaign"}</button>
          )}
        </div>
      </div>
      </div>
      </div>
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
  const id = useId();
  // Name the first control inside by the visible question.
  return (
    <div role="group" aria-labelledby={label ? id : undefined}>
      {label && <p id={id} className="mb-2.5 text-title3 font-semibold">{label}</p>}
      <LabelledBy id={label ? id : undefined}>{children}</LabelledBy>
      {hint && <p className="mt-1.5 text-footnote text-charcoal-60">{hint}</p>}
    </div>
  );
}

/** Points the first input/select/textarea/editor inside at the field's visible label. */
function LabelledBy({ id, children }: { id?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("input:not([type=file]):not([type=checkbox]), select, textarea, [contenteditable=true]");
    if (el && id && !el.getAttribute("aria-label")) el.setAttribute("aria-labelledby", id);
  });
  return <div ref={ref}>{children}</div>;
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
