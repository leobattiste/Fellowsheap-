"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ChevronLeft, Share, Flag, Ban, MoreHorizontal, Megaphone, Compass, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { category, dollars, progress } from "@/lib/categories";
import { Avatar, Button, Empty, Progress, Sheet, Verified } from "@/components/ui";
import { Cover, SaveButton, STATUS_LABEL } from "@/components/campaign-card";
import { DonateSheet } from "@/components/donate-sheet";
import { ReportSheet } from "@/components/report-sheet";
import type { CampaignDetail } from "@/lib/types";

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
  const { loadCampaign, me, signedIn, requireAccount, showToast, setBlocked, postUpdate, deleteUpdate, confirmDonation, hydrated, campaigns } = useApp();
  const [c, setC] = useState<CampaignDetail | null | undefined>(undefined);
  const [sheet, setSheet] = useState<null | "donate" | "more" | "report">(null);
  const [slide, setSlide] = useState(0);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);

  const load = useCallback(() => loadCampaign(id).then(setC), [id, loadCampaign]);
  useEffect(() => { if (hydrated) load(); }, [hydrated, load, campaigns]);

  // Back from Stripe Checkout
  const sessionId = search.get("donated");
  useEffect(() => {
    if (!sessionId) return;
    confirmDonation(sessionId, id).then((ok) => {
      showToast(ok ? "Thank you for your donation" : "We're confirming your donation. It can take a minute to appear.");
      router.replace(`/campaign/${id}`);
      load();
    });
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (c === undefined) return <div className="grid h-[60vh] place-items-center text-subhead text-charcoal-60">Loading…</div>;
  if (c === null) return <Empty icon={<Compass className="h-6 w-6" />} title="Campaign not found" text="It may have been removed or isn't public yet." action={<Link href="/explore"><Button variant="tinted">Back to Explore</Button></Link>} />;

  const mine = c.student.id === me.id;
  const first = c.student.name.split(" ")[0];
  const pct = progress(c.raisedCents, c.goalCents);
  const photos = [c.coverUrl, ...c.photos].filter((u): u is string => Boolean(u));
  const live = c.status === "active";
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

  return (
    <div className="relative pb-[calc(32px+var(--safe-bottom))]">
      <div className="sticky top-0 z-30 flex items-center justify-between bg-cream px-3 pb-2 pt-[calc(8px+var(--safe-top))]">
        <button onClick={() => (history.length > 1 ? router.back() : router.push("/explore"))} aria-label="Back" className="grid h-[46px] w-[46px] place-items-center rounded-full text-forest">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <div className="flex gap-2">
          <button aria-label="Share" onClick={share} className="grid h-[46px] w-[46px] place-items-center rounded-full text-forest"><Share className="h-6 w-6" /></button>
          {!mine && <SaveButton id={c.id} />}
        </div>
      </div>

      {/* Photos */}
      <div className="px-4">
        <div className="relative">
          <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[20px]"
            onScroll={(e) => { const el = e.currentTarget; setSlide(Math.round(el.scrollLeft / el.clientWidth)); }}>
            {photos.length ? photos.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url + i} src={url} alt={`${c.title}, photo ${i + 1}`} className="aspect-[4/3] w-full shrink-0 snap-center object-cover" />
            )) : <Cover campaign={c} className="aspect-[4/3] w-full shrink-0" iconClass="h-20 w-20" />}
          </div>
          {photos.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
              {photos.map((u, i) => <span key={u + i} className={clsx("h-2 w-2 rounded-full border border-white", i === slide ? "bg-white" : "bg-transparent")} />)}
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
          {c.status === "closed" && "This campaign is no longer accepting donations."}
        </div>
      )}

      <div className="px-4 pt-5">
        <span className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-line px-3 text-footnote text-forest">
          {(() => { const { Icon, name } = category(c.category); return <><Icon className="h-[18px] w-[18px]" />{name}</>; })()}
        </span>
        <h1 className="mt-3 text-[28px] font-bold leading-tight">{c.title}</h1>

        <Link href={profileHref} className="mt-4 flex items-center gap-3">
          <Avatar person={c.student} size={46} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-body font-semibold">{c.student.name}{c.student.verified && <Verified className="h-5 w-5 text-forest" />}</p>
            <p className="truncate text-subhead text-charcoal-60">{c.college || c.studentCollege || "College student"}{c.student.verified ? " · Verified student" : ""}</p>
          </div>
        </Link>
      </div>

      {/* Funding */}
      <div className="mx-4 mt-5 rounded-[20px] border border-line p-4">
        <p className="text-title3 font-semibold">{dollars(c.raisedCents)} <span className="text-body font-normal text-charcoal-60">raised of {dollars(c.goalCents)}</span></p>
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
            <Button onClick={() => setSheet("donate")} disabled={!live} className="flex-1">Donate</Button>
            <Button variant="tinted" onClick={message} className="flex-1">Message</Button>
          </>
        )}
        <button onClick={() => setSheet("more")} aria-label="More" className="pressable grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line text-forest">
          <MoreHorizontal className="h-6 w-6" />
        </button>
      </div>

      <section className="mt-7 px-4">
        <h2 className="mb-2.5 text-title3 font-semibold">The need</h2>
        <p className={clsx("whitespace-pre-line text-body leading-[24px]", !expanded && "line-clamp-6")}>{c.description}</p>
        {c.description.length > 320 && (
          <button onClick={() => setExpanded((x) => !x)} className="mt-1 text-body text-forest underline underline-offset-4">{expanded ? "Show less" : "Read more"}</button>
        )}
      </section>

      <section className="mt-7 px-4">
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

      <section className="mt-7 px-4">
        <h2 className="mb-2.5 text-title3 font-semibold">Supporters</h2>
        {c.recent.length ? (
          <div className="flex flex-col gap-2.5">
            {c.recent.map((d) => (
              <div key={d.id} className="rounded-[20px] border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  {d.name && d.username
                    ? <Link href={`/u/${d.username}`} className="text-body font-semibold">{d.name}</Link>
                    : <span className="text-body font-semibold">{d.name ?? "Anonymous"}</span>}
                  <span className="text-body">{dollars(d.amountCents)}</span>
                </div>
                {d.message && <p className="mt-1 text-subhead">{d.message}</p>}
                <p className="mt-1 text-caption text-charcoal-60">{when(d.createdAt)}</p>
              </div>
            ))}
          </div>
        ) : <p className="text-subhead text-charcoal-60">Be the first to support {first}.</p>}
      </section>

      <p className="mx-4 mt-7 text-footnote text-charcoal-60">
        Fellowsheap verifies student enrollment by school email and reviews every campaign before it goes live. Donations are gifts to the student and aren&apos;t tax-deductible.
      </p>

      <DonateSheet campaign={c} open={sheet === "donate"} onClose={() => { setSheet(null); load(); }} />
      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title="Campaign" hideTitle detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          <button onClick={share} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Share className="h-6 w-6" />Share campaign</button>
          {!mine && (
            <>
              <button onClick={() => { if (!signedIn) { setSheet(null); requireAccount(); return; } setSheet("report"); }} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Flag className="h-6 w-6" />Report campaign</button>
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
