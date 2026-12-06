"use client";
import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { ChevronLeft, Share, Lock, MapPin, Clock, Languages, Video, Phone, Users, Flag, Ban, MessageCircle, ShieldCheck, MoreHorizontal } from "@/components/hi";
import { useApp } from "@/lib/store";
import { activityName } from "@/lib/demo-data";
import { ACTIVITY_ICON } from "@/components/icons";
import { Portrait, Verified, Stars, Button, Sheet, Group, Row, Empty } from "@/components/ui";
import { SaveButton, lowestRate } from "@/components/fellow-card";
import { BookingSheet, fmtHour } from "@/components/booking-sheet";
import { MembershipPitch } from "@/components/membership";
import { ReportSheet } from "@/components/report-sheet";
import { getSupabase } from "@/lib/supabase";
import type { Review } from "@/lib/types";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export default function FellowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { fellow, me, showToast, mode, requireAccount, setBlocked } = useApp();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const router = useRouter();
  const f = fellow(id);
  const [sheet, setSheet] = useState<null | "book" | "join" | "more" | "report">(null);
  const [compact, setCompact] = useState(false);
  const [tab, setTab] = useState<"about" | "gallery">("about");
  const ref = useRef<HTMLDivElement>(null);
  const member = Boolean(me.membership);
  const isMine = id === "me" || id === me.id;

  // Live: full reviews load for members only
  useEffect(() => {
    if (mode !== "live" || !member || id === "me") return;
    getSupabase()?.rpc("fellow_reviews", { p_fellow: id }).then(({ data }) => {
      if (data) setReviews((data as { id: string; author: string; rating: number; body: string; activity: string; created_at: string }[])
        .map((r) => ({ id: r.id, author: r.author, rating: r.rating, text: r.body, date: r.created_at, activity: r.activity as Review["activity"] })));
    });
  }, [mode, member, id]);

  useEffect(() => {
    const s = ref.current?.closest(".app-scroll");
    if (!s) return;
    const on = () => setCompact(Math.max(s.scrollTop, window.scrollY) > 380);
    s.addEventListener("scroll", on, { passive: true });
    window.addEventListener("scroll", on, { passive: true });
    return () => { s.removeEventListener("scroll", on); window.removeEventListener("scroll", on); };
  }, []);

  if (!f) return <Empty icon={<Users className="h-6 w-6" />} title="Friend not found" text="This profile may be hidden or no longer listed." action={<Link href="/discover"><Button variant="tinted">Back to Discover</Button></Link>} />;

  const first = f.displayName.split(" ")[0];
  const gated = (next: "book" | "message") => {
    if (!requireAccount()) return;
    if (isMine) return showToast("This is your own listing");
    if (!member) return setSheet("join");
    next === "book" ? setSheet("book") : router.push(`/messages/new?fellow=${f.id}`);
  };

  return (
    <div ref={ref} className="relative pb-[calc(32px+var(--safe-bottom))]">
      {/* Floating chrome, turns into a bar after the hero */}
      <div className={clsx("sticky top-0 z-30 -mb-[calc(62px+var(--safe-top))] flex items-center justify-between px-3 pb-2 pt-[calc(8px+var(--safe-top))] transition-colors duration-200",
        "bg-cream")}>
        <button onClick={() => router.back()} aria-label="Back" className={clsx("grid h-[46px] w-[46px] place-items-center rounded-full", "text-forest")}>
          <ChevronLeft className="h-6 w-6" strokeWidth={2.4} />
        </button>
        <span className={clsx("text-headline transition-opacity", compact ? "opacity-100" : "opacity-0")}>{f.displayName}</span>
        <div className="flex gap-2">
          <button aria-label="Share" onClick={() => { navigator.clipboard?.writeText(location.href); showToast("Link copied"); }}
            className={clsx("grid h-[46px] w-[46px] place-items-center rounded-full", "text-forest")}>
            <Share className="h-6 w-6" strokeWidth={2.2} />
          </button>
          <SaveButton id={f.id} />
        </div>
      </div>

      {/* Photo, its own square section */}
      <div className="px-4 pt-[calc(62px+var(--safe-top))]">
        <div className="aspect-square overflow-hidden rounded-[20px]">
          <Portrait fellow={f} className="h-full w-full" initialsClass="text-[96px]" />
        </div>
      </div>

      <div className="pt-5">
        <div className="mb-5 px-4">
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-[34px] font-semibold leading-tight">{f.displayName}</h1>
            {f.verified && <Verified />}
          </div>
          <p className="text-subhead text-charcoal-60">{f.age} · {f.city === "Online" ? "Online only" : `${f.city}, ${f.state}`}</p>
        </div>
        {/* Stat strip, App Store style */}
        <div className="no-scrollbar mx-4 flex divide-x-[.5px] divide-sep overflow-x-auto text-center">
          {[
            [f.reviewCount ? f.rating.toFixed(1) : "New", f.reviewCount ? `${f.reviewCount} reviews` : "No reviews yet"],
            [`$${lowestRate(f)}`, "from / hour"],
            [`${f.minHours} hr`, "minimum"],
            [f.meeting.includes("in_person") ? `${f.travelMiles} mi` : "Online", f.meeting.includes("in_person") ? "travel radius" : "sessions"],
          ].map(([a, b]) => (
            <div key={b} className="min-w-[88px] flex-1 px-2">
              <div className="text-title3 font-semibold tabular-nums">{a}</div>
              <div className="text-caption text-charcoal-60">{b}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-2 px-4">
          <Button onClick={() => gated("book")} className="flex-1">{member ? "Book" : "Join to book"}</Button>
          <Button variant="tinted" onClick={() => gated("message")} className="flex-1">Message</Button>
          <button onClick={() => setSheet("more")} aria-label="More" className="pressable grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line text-forest">
            <MoreHorizontal className="h-6 w-6" />
          </button>
        </div>

        <div role="tablist" className="mt-6 flex border-b border-line px-4">
          {(["about", "gallery"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={clsx("-mb-px h-[46px] flex-1 border-b-2 text-body", tab === t ? "border-forest text-forest" : "border-transparent text-charcoal-60")}>
              {t === "about" ? "About" : "Gallery"}
            </button>
          ))}
        </div>

        {tab === "gallery" && (
          <section className="mt-5 px-4">
            {[f.photoUrl, ...(f.gallery ?? [])].filter(Boolean).length ? (
              <div className="grid grid-cols-2 gap-2">
                {[f.photoUrl, ...(f.gallery ?? [])].filter((u): u is string => Boolean(u)).map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt={`${f.displayName}, photo ${i + 1}`} className="aspect-square w-full rounded-[20px] object-cover" />
                ))}
              </div>
            ) : <p className="text-subhead text-charcoal-60">{first} hasn&apos;t added photos yet.</p>}
          </section>
        )}

        {tab === "about" && (<>
        <Section title="About">
          <div className={clsx("relative text-body leading-[24px]", !member && "max-h-[72px] overflow-hidden")}>
            {f.about}
            {!member && <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-cream" />}
          </div>
        </Section>

        <Section title="Ways to meet">
          <div className="grid grid-cols-3 gap-2">
            {(["in_person", "video", "voice"] as const).map((m) => {
              const on = f.meeting.includes(m);
              const Icon = m === "in_person" ? Users : m === "video" ? Video : Phone;
              return (
                <div key={m} className={clsx("rounded-[20px] border border-line p-4", !on && "opacity-35")}>
                  <Icon className="h-6 w-6 text-forest" />
                  <div className="mt-2 text-footnote font-semibold">{m === "in_person" ? "In person" : m === "video" ? "Video" : "Voice"}</div>
                  <div className="text-footnote text-charcoal-60">{on ? `$${m === "in_person" ? f.rateInPerson : f.rateOnline}/hr` : "Not offered"}</div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Activities">
          <div className="flex flex-wrap gap-2">
            {f.activities.map((a) => {
              const I = ACTIVITY_ICON[a];
              return <span key={a} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-subhead font-medium text-forest"><I className="h-6 w-6" />{activityName(a)}</span>;
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {f.interests.map((i) => <span key={i} className="rounded-full border border-line px-3 py-1 text-footnote">{i}</span>)}
          </div>
        </Section>

        <Section title="Availability">
          <div className="rounded-[20px] border border-line p-4">
            <div className="grid grid-cols-7 gap-1.5">
              {DOW.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <span className="text-caption text-charcoal-60">{d}</span>
                  <span className={clsx("h-[46px] w-full rounded-full", f.availability.includes(i) ? "bg-forest" : "border border-line")} aria-label={f.availability.includes(i) ? "Available" : "Unavailable"} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-4 text-footnote text-charcoal-60">
              <span className="inline-flex items-center gap-1"><Clock className="h-6 w-6" />{fmtHour(f.hours[0])} – {fmtHour(f.hours[1])}</span>
              <span>{f.noticeHours} hr notice</span>
            </div>
          </div>
        </Section>

        <Group className="mt-6 !px-4" >
          <Row icon={<Languages className="h-6 w-6" />} label="Languages" detail={f.languages.join(", ")} />
          <Row icon={<MapPin className="h-6 w-6" />} iconBg="#6B6B6B" label="Area" detail={f.city === "Online" ? "Online" : `${f.city}, ${f.state}`} />
          <Row icon={<ShieldCheck className="h-6 w-6" />} iconBg="#555555" label="Identity" detail={f.verified ? "Verified" : "Pending"} />
        </Group>

        {f.boundaries && (
          <Section title={`${first}'s boundaries`}>
            <p className="rounded-[20px] border border-line p-4 text-subhead">{f.boundaries}</p>
          </Section>
        )}

        <Section title="Reviews" action={f.reviewCount ? <Stars value={f.rating} size={15} /> : undefined}>
          {!member ? (
            <button onClick={() => setSheet("join")} className="flex w-full items-center gap-3 rounded-[20px] border border-line p-4 text-left">
              <Lock className="h-6 w-6 text-forest" />
              <span className="flex-1 text-subhead">Members can read all {f.reviewCount} reviews</span>
              <span className="text-body text-forest">Join</span>
            </button>
          ) : (reviews ?? f.reviews).length ? (
            <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4">
              {(reviews ?? f.reviews).map((r) => (
                <figure key={r.id} className="w-[280px] shrink-0 snap-start rounded-[20px] border border-line p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-headline">{r.author}</span>
                    <span className="text-forest">{"★".repeat(r.rating)}</span>
                  </div>
                  <blockquote className="mt-1.5 text-subhead leading-5">{r.text}</blockquote>
                  <figcaption className="mt-2 text-caption text-charcoal-60">{r.activity && activityName(r.activity)} · {new Date(r.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</figcaption>
                </figure>
              ))}
            </div>
          ) : <p className="text-subhead text-charcoal-60">No reviews yet. Be the first to book {first}.</p>}
        </Section>

        </>)}

      </div>

      <BookingSheet fellow={f} open={sheet === "book"} onClose={() => setSheet(null)} />
      <Sheet open={sheet === "join"} onClose={() => setSheet(null)} title="Membership">
        <MembershipPitch onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={first} detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          {[
            { Icon: Share, label: "Share profile", on: () => { navigator.clipboard?.writeText(location.href); showToast("Link copied"); setSheet(null); }, red: false },
            { Icon: Flag, label: `Report ${first}`, on: () => setSheet("report"), red: false },
            { Icon: Ban, label: `Block ${first}`, on: async () => { setSheet(null); if (!requireAccount()) return; await setBlocked(f.id, true); showToast(`${first} blocked`); router.push("/discover"); }, red: true },
          ].map(({ Icon, label, on, red }) => (
            <button key={label} onClick={on} className={clsx("flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body", red ? "text-[#D92D20]" : "text-forest")}>
              <Icon className="h-6 w-6" />{label}
            </button>
          ))}
        </div>
      </Sheet>
      <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} name={first} subjectId={f.id} />
    </div>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="mt-7 px-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-title3 font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

