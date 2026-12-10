"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { Heart, Share, Flag, Ban, MoreHorizontal, Megaphone, Compass, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { category, dollars, progress } from "@/lib/categories";
import { Avatar, Button, Empty, Progress, Sheet, Skeleton } from "@/components/ui";
import { Cover, STATUS_LABEL } from "@/components/campaign-card";
import { DonateSheet } from "@/components/donate-sheet";
import { ThankYou } from "@/components/thank-you";
import { Confetti, FadeImg, useCountUp } from "@/components/motion";
import { Story } from "@/components/story";
import { posStyle } from "@/lib/photo";
import { storyText } from "@/components/rich-editor";
import { ReportSheet } from "@/components/report-sheet";
import type { CampaignDetail, DonationConfirmation } from "@/lib/types";

const when = (iso: string) => {
  const d = (Date.now() - +new Date(iso)) / 864e5;
  if (d < 1) return "Today";
  if (d < 2) return "Yesterday";
  if (d < 7) return `${Math.floor(d)} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const { saved, toggleSave, loadCampaign, me, signedIn, requireAccount, showToast, mode, setBlocked, postUpdate, deleteUpdate, confirmDonation, hydrated, campaigns } = useApp();
  const [c, setC] = useState<CampaignDetail | null | undefined>(undefined);
  const [sheet, setSheet] = useState<null | "donate" | "more" | "report">(null);
  const [slide, setSlide] = useState(0);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [thanks, setThanks] = useState<number | null | false>(false);
  // Raised amount counts up from what this browser saw last time.
  const [seenFrom, setSeenFrom] = useState<number | null | undefined>(undefined);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!c) return;
    const key = `fs:seen:${c.id}`;
    try {
      const prev = localStorage.getItem(key);
      setSeenFrom(prev === null ? null : Number(prev));
      localStorage.setItem(key, String(c.raisedCents));
      // Student sees confetti once when their goal is reached.
      const gk = `fs:goal:${c.id}`;
      if (c.student.id === me.id && c.raisedCents >= c.goalCents && !localStorage.getItem(gk)) { localStorage.setItem(gk, "1"); setCelebrate(true); }
    } catch { setSeenFrom(null); }
  }, [c?.id, c?.raisedCents]); // eslint-disable-line react-hooks/exhaustive-deps
  const raisedShown = useCountUp(c && seenFrom !== undefined ? c.raisedCents : null, seenFrom);
  const storyRef = useRef<HTMLDivElement>(null);
  const [storyClipped, setStoryClipped] = useState(false);
  // Phones: a slim Donate bar appears once the funding panel scrolls off screen
  const [barOn, setBarOn] = useState(false);
  const panelObs = useRef<IntersectionObserver | null>(null);
  const phonePanelRef = useCallback((el: HTMLDivElement | null) => {
    panelObs.current?.disconnect();
    if (!el || typeof IntersectionObserver === "undefined") return;
    panelObs.current = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting && e.boundingClientRect.top < 0));
    panelObs.current.observe(el);
  }, []);
  useEffect(() => {
    const el = storyRef.current; if (!el || expanded) return;
    const check = () => setStoryClipped(el.scrollHeight > el.clientHeight + 2);
    check();
    const ro = new ResizeObserver(check); ro.observe(el);
    el.querySelectorAll("img").forEach((img) => img.addEventListener("load", check));
    return () => ro.disconnect();
  });
  const [confirmation, setConfirmation] = useState<DonationConfirmation | "checking" | null>(null);
  const [confirmationAttempt, setConfirmationAttempt] = useState(0);

  const load = useCallback(() => loadCampaign(id).then(setC), [id, loadCampaign]);
  useEffect(() => { if (hydrated) load(); }, [hydrated, load, campaigns]);

  // Back from Stripe Checkout
  const sessionId = search.get("donated");
  useEffect(() => {
    if (!sessionId || !hydrated) return;
    let canceled = false;
    setConfirmation("checking");
    confirmDonation(sessionId, id).then(({ status, amountCents }) => {
      if (canceled) return;
      setConfirmation(status);
      if (status === "confirmed") {
        const cents = typeof amountCents === "number" && Number.isSafeInteger(amountCents) && amountCents >= 100 && amountCents <= 1000000 ? amountCents : null;
        try {
          sessionStorage.removeItem("fs:lastDonation");
        } catch {}
        setThanks(cents);
        router.replace(`/campaign/${id}`, { scroll: false });
        load();
      }
    });
    return () => { canceled = true; };
  }, [sessionId, id, hydrated, confirmationAttempt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (c === undefined) return <CampaignSkeleton />;
  if (c === null) return <Empty icon={<Compass className="h-6 w-6" />} title="Campaign not found" text="It may have been removed or isn't public yet." action={<Link href="/explore"><Button variant="tinted">Back to Donate</Button></Link>} />;

  const mine = c.student.id === me.id;
  const first = c.student.name.split(" ")[0];
  const pct = progress(c.raisedCents, c.goalCents);
  const photos = [c.coverUrl, ...c.photos].filter((u): u is string => Boolean(u));
  const live = c.status === "active";
  const goalReached = c.raisedCents >= c.goalCents;
  const recent24 = c.recent.filter((d) => Date.now() - +new Date(d.createdAt) < 864e5).reduce((n, d) => n + d.amountCents, 0);
  const profileHref = `/u/${c.student.username ?? c.student.id}`;

  const share = async () => {
    const url = `${location.origin}/campaign/${c.id}`;
    try {
      if (navigator.share) await navigator.share({ title: c.title, url });
      else { await navigator.clipboard.writeText(url); showToast("Link copied"); }
    } catch {}
    setSheet(null);
  };
  const message = () => {
    if (!requireAccount()) return;
    router.push(`/messages/new?to=${c.student.id}&name=${encodeURIComponent(c.student.name)}`);
  };
  const submitUpdate = async () => {
    if (!draft.trim()) return;
    if (await postUpdate(c.id, draft)) { setDraft(""); load(); }
  };

  const panel = (
    <>
      <div className="px-4 pt-4 lg:pt-0">
        <Link href={profileHref} className="flex items-center gap-3 rounded-[20px] border border-line p-4">
          <Avatar person={c.student} size={46} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-body font-semibold">{c.student.name}</p>
            {c.location && <p className="truncate text-subhead text-charcoal-60">{c.location}</p>}
          </div>
        </Link>
      </div>
      {/* Funding */}
      <div className="mx-4 mt-5 rounded-[20px] border border-line p-4 lg:mt-[10px]">
        {goalReached && <p className="mb-2 inline-flex rounded-full border border-money px-3 py-1 text-footnote text-money">Goal reached</p>}
        <p className="text-title3 font-semibold"><span className="tabular-nums text-money">{dollars(raisedShown)}</span> <span className="text-body font-normal text-charcoal-60">raised of {dollars(c.goalCents)}</span></p>
        {recent24 > 0 && <p className="mt-1 text-footnote text-charcoal-60"><span className="font-semibold text-money">{dollars(recent24)}</span> raised in the last 24 hours</p>}
        <Progress value={pct} className="mt-3" />
        <div className="mt-3 flex text-center">
          <div className="flex-1"><div className="text-headline font-semibold">{pct}%</div><div className="text-caption text-charcoal-60">of goal</div></div>
          <div className="flex-1 border-x border-line"><div className="text-headline font-semibold">{c.supporters}</div><div className="text-caption text-charcoal-60">{c.supporters === 1 ? "supporter" : "supporters"}</div></div>
          <div className="flex-1"><div className="text-headline font-semibold">{dollars(Math.max(0, c.goalCents - c.raisedCents))}</div><div className="text-caption text-charcoal-60">to go</div></div>
        </div>
      </div>

      <div className="mt-4 flex gap-2 px-4">
        {mine ? (
          <Link href={`/fundraise/edit?id=${c.id}`} className="flex-1"><Button className="w-full"><Edit className="h-6 w-6" />Edit campaign</Button></Link>
        ) : (
          <>
            <Button onClick={() => setSheet("donate")} disabled={!live || Boolean(sessionId && confirmation !== "confirmed")} className="flex-1">Donate</Button>
            <Button variant="tinted" onClick={message} className="flex-1">Message</Button>
          </>
        )}
        <button onClick={() => setSheet("more")} aria-label="More" className="pressable grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line text-forest">
          <MoreHorizontal className="h-6 w-6" />
        </button>
      </div>

    </>
  );

  return (
    <div className={clsx("relative lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-10", !mine && live ? "pb-[calc(84px+var(--safe-bottom))] lg:pb-2" : "pb-[calc(8px+var(--safe-bottom))]")}>
      <div className="min-w-0">
      {sessionId && confirmation !== "confirmed" && (
        <section className="mx-4 mb-5 rounded-[20px] border border-line p-4 lg:col-span-2" aria-live="polite">
          <h2 className="text-headline font-semibold">{confirmation === "failed" ? "We couldn't confirm your donation" : "Confirming your donation"}</h2>
          <p className="mt-1 text-subhead text-charcoal-60">{confirmation === "failed"
            ? "Check the status again before making another donation. If you completed checkout, your payment may still be processing."
            : "Your payment may take a moment to confirm. You can check again or return to this page later."}</p>
          <Button className="mt-3 w-full" variant="tinted" disabled={confirmation === "checking"} onClick={() => setConfirmationAttempt((n) => n + 1)}>{confirmation === "checking" ? "Checking…" : "Check status again"}</Button>
          {confirmation === "failed" && <Button className="mt-2 w-full" variant="plain" onClick={() => router.replace(`/campaign/${id}`, { scroll: false })}>Return to campaign</Button>}
        </section>
      )}
      {/* Desktop: category and title lead, above the photos */}
      <div className="hidden px-4 pb-5 lg:block">
        <p className="text-subhead text-charcoal-60">{category(c.category).name}</p>
        <h1 className="mt-1 text-[32px] font-bold leading-tight">{c.title}</h1>
      </div>
      {/* Photos: desktop gallery */}
      <div className="hidden px-4 lg:block">
        {photos.length ? (
          <>
            <FadeImg src={photos[Math.min(slide, photos.length - 1)]} alt={`${c.title}, photo ${Math.min(slide, photos.length - 1) + 1}`} style={posStyle(photos[Math.min(slide, photos.length - 1)])}
              className="aspect-[4/3] w-full rounded-[20px] object-cover" />
            {photos.length > 1 && (
              <div className="mt-[10px] grid grid-cols-6 gap-[10px]">
                {photos.map((u, i) => (
                  <button key={u + i} onClick={() => setSlide(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === slide}
                    className={clsx("overflow-hidden rounded-[14px] border", i === slide ? "border-forest" : "border-transparent")}>
                    <FadeImg src={u} alt="" style={posStyle(u)} className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </>
        ) : <Cover campaign={c} className="aspect-[2/1] w-full rounded-[20px]" iconClass="h-16 w-16" />}
      </div>

      {/* Photos: phone carousel */}
      <div className="px-4 lg:hidden">
        <div className="relative">
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-[10px] overflow-x-auto scroll-px-4 px-4"
            onScroll={(e) => { const el = e.currentTarget; const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth; setSlide(Math.max(0, Math.min(photos.length - 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 ? photos.length - 1 : Math.round((el.scrollLeft + el.clientWidth / 2 - 16 - w / 2) / (w + 10))))); }}>
            {photos.length ? photos.map((url, i) => (
              <FadeImg key={url + i} src={url} alt={`${c.title}, photo ${i + 1}`} style={posStyle(url)}
                className={clsx("aspect-square shrink-0 rounded-[20px] object-cover", photos.length > 1 ? "w-[calc(100%-36px)] md:w-[440px]" : "w-full md:w-[440px]", i === 0 ? "snap-start" : i === photos.length - 1 ? "snap-end" : "snap-center")} />
            )) : <Cover campaign={c} className="aspect-square w-full shrink-0 rounded-[20px]" iconClass="h-20 w-20" />}
          </div>
          {photos.length > 1 && (
            <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
              {photos.map((u, i) => <span key={u + i} className={clsx("h-2 w-2 rounded-full", i === slide ? "bg-forest" : "bg-line")} />)}
            </div>
          )}
        </div>
      </div>

      {!live && (
        <div className="mx-4 mt-4 rounded-[20px] border border-line p-4 text-subhead">
          <span className="font-semibold">{STATUS_LABEL[c.status]}. </span>
          {c.status === "pending" && "Our team is reviewing this campaign. It goes public once approved."}
          {c.status === "draft" && "Only you can see this draft."}
          {c.status === "rejected" && (c.reviewNote ? `Reviewer note: ${c.reviewNote}` : "Edit the campaign and resubmit it for review.")}
          {c.status === "closed" && `This campaign closed${c.closedAt ? ` on ${new Date(c.closedAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })}` : ""} and no longer accepts donations. It raised ${dollars(c.raisedCents)} from ${c.supporters} ${c.supporters === 1 ? "supporter" : "supporters"}.${mine ? "" : ` You can still follow ${first} or read updates below.`}`}
        </div>
      )}

      <div className="px-4 pt-5 lg:hidden">
        <p className="text-subhead text-charcoal-60">{category(c.category).name}</p>
        <h2 className="mt-1 text-[28px] font-bold leading-tight">{c.title}</h2>
      </div>

      <div className="lg:hidden" ref={phonePanelRef}>{panel}</div>

      <section className="mx-4 mt-7 border-t border-line pt-7">
        <h2 className="mb-2.5 text-title3 font-semibold">Story</h2>
        <div ref={storyRef} className={clsx("relative", !expanded && "max-h-[260px] overflow-hidden")}>
          <Story html={c.description} className="text-body leading-[24px]" />
          {!expanded && storyClipped && <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-cream to-transparent" />}
        </div>
        {(storyClipped || expanded) && (
          <button onClick={() => setExpanded((x) => !x)} className="mt-1 text-body text-forest underline underline-offset-4">{expanded ? "Show less" : "Read more"}</button>
        )}
      </section>

      <section className="mx-4 mt-7 border-t border-line pt-7">
        <h2 className="mb-2.5 text-title3 font-semibold">Updates{c.updates.length ? ` (${c.updates.length})` : ""}</h2>
        {mine && (c.status === "active" || c.status === "closed") && (
          <div className="mb-3 rounded-[20px] border border-line p-4">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, 3000))} rows={3}
              placeholder="Share progress with your supporters" className="w-full resize-none bg-transparent text-body outline-none placeholder:text-charcoal-60" />
            <div className="mt-2 flex justify-end"><Button onClick={submitUpdate} disabled={!draft.trim()}>Post update</Button></div>
          </div>
        )}
        {c.updates.length ? (
          <div className="flex flex-col gap-2.5">
            {c.updates.map((u) => (
              <article key={u.id} className="rounded-[20px] border border-line p-4">
                <div className="flex items-center gap-2 text-footnote text-charcoal-60">
                  <Megaphone className="h-[18px] w-[18px]" />{when(u.createdAt)}
                  {mine && <button onClick={async () => { await deleteUpdate(u.id); load(); }} className="ml-auto text-footnote text-charcoal-60 underline">Delete</button>}
                </div>
                <p className="mt-1.5 whitespace-pre-line text-body">{u.body}</p>
              </article>
            ))}
          </div>
        ) : <p className="text-subhead text-charcoal-60">{mine ? "Post an update to thank supporters and share progress." : `No updates from ${first} yet.`}</p>}
      </section>

      <section className="mx-4 mt-7 border-t border-line pt-7">
        <h2 className="mb-2.5 text-title3 font-semibold">Supporters</h2>
        {c.recent.length ? (
          <div className="flex flex-col gap-2.5">
            {c.recent.map((d) => (
              <div key={d.id} className="rounded-[20px] border border-line p-4">
                <div className="flex items-center gap-3">
                  <Avatar person={{ id: d.username ?? d.id, name: d.name ?? "Anonymous" }} size={40} />
                  <div className="min-w-0 flex-1">{d.name && d.username
                    ? <Link href={`/u/${d.username}`} className="text-body font-semibold">{d.name}</Link>
                    : <span className="text-body font-semibold">{d.name ?? "Anonymous"}</span>}</div>
                  <span className="text-body font-semibold text-money">{dollars(d.amountCents)}</span>
                </div>
                {d.message && <p className="mt-1 text-subhead">{d.message}</p>}
                <p className="mt-1 text-caption text-charcoal-60">{when(d.createdAt)}</p>
              </div>
            ))}
          </div>
        ) : <p className="text-subhead text-charcoal-60">Be the first to support {first}.</p>}
      </section>

      <p className="mx-4 mt-7 text-footnote text-charcoal-60 lg:hidden">
        Fellowsheap verifies student enrollment by school email and reviews every campaign before it goes live. Donations are gifts to the student and aren&apos;t tax-deductible.
      </p>
      </div>

      {/* Desktop: the funding panel stays in view while the story scrolls */}
      <aside className="hidden lg:sticky lg:top-6 lg:block" aria-label="Support this campaign">
        {panel}
        <div className="mx-4 mt-6 border-t border-line pt-5">
          <p className="text-footnote text-charcoal-60">Fellowsheap verifies student enrollment by school email and reviews every campaign before it goes live. Donations are gifts to the student and aren&apos;t tax-deductible.</p>
          <button onClick={share} className="mt-3 inline-flex items-center gap-2 text-subhead text-forest underline underline-offset-4"><Share className="h-5 w-5" />Share campaign</button>
        </div>
      </aside>

      {/* Phones: Donate stays one tap away after the panel scrolls off */}
      {!mine && live && (
        <div aria-hidden={!barOn} className={clsx("fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-line bg-cream px-4 pb-[calc(10px+var(--safe-bottom))] pt-[10px] transition-transform duration-300 ease-ios md:max-w-[760px] lg:hidden",
          barOn ? "translate-y-0" : "pointer-events-none translate-y-full")}>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-headline font-semibold"><span className="tabular-nums text-money">{dollars(c.raisedCents)}</span> <span className="text-subhead font-normal text-charcoal-60">of {dollars(c.goalCents)}</span></p>
              <p className="truncate text-footnote text-charcoal-60">{c.supporters} {c.supporters === 1 ? "supporter" : "supporters"}</p>
            </div>
            <Button tabIndex={barOn ? 0 : -1} onClick={() => setSheet("donate")} disabled={Boolean(sessionId && confirmation !== "confirmed")} className="px-8">Donate</Button>
          </div>
        </div>
      )}

      <DonateSheet campaign={c} open={sheet === "donate"} onClose={() => { setSheet(null); load(); }} onDonated={(cents) => { if (mode === "preview") { setConfirmation("confirmed"); setThanks(cents); } }} />
      <ThankYou campaign={c} amountCents={thanks || null} open={thanks !== false} onClose={() => setThanks(false)} />
      <Confetti run={celebrate} />
      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title="Campaign" hideTitle detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          <button onClick={share} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Share className="h-6 w-6" />Share campaign</button>
          {signedIn && (
            <button onClick={() => { toggleSave(c.id); setTimeout(() => setSheet(null), 380); }} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest">
              <Heart key={String(saved.includes(c.id))} className={clsx("h-6 w-6", saved.includes(c.id) && "animate-pop fill-current")} />{saved.includes(c.id) ? "Remove bookmark" : "Bookmark campaign"}
            </button>
          )}
          {!mine && signedIn && (
            <>
              <button onClick={() => setSheet("report")} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Flag className="h-6 w-6" />Report campaign</button>
              <button onClick={async () => { setSheet(null); if (!requireAccount()) return; await setBlocked(c.student.id, true); showToast(`${first} blocked`); router.push("/explore"); }}
                className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-[#D92D20]"><Ban className="h-6 w-6" />Block {first}</button>
            </>
          )}
        </div>
      </Sheet>
      <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} name={first} subjectId={c.student.id} campaignId={c.id} />
    </div>
  );
}

function CampaignSkeleton() {
  return (
    <div className="px-4" aria-busy="true" aria-label="Loading campaign">
      <Skeleton className="aspect-square w-full rounded-[20px]" />
      <Skeleton className="mt-5 h-3 w-24" />
      <Skeleton className="mt-2 h-7 w-4/5" />
      <Skeleton className="mt-4 h-[78px] w-full rounded-[20px]" />
      <Skeleton className="mt-5 h-[132px] w-full rounded-[20px]" />
    </div>
  );
}
