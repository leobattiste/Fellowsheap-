"use client";
import Link from "next/link";
import clsx from "clsx";
import { Heart } from "@/components/hi";
import { useApp } from "@/lib/store";
import { category, dollars, progress } from "@/lib/categories";
import { toneOf, Progress, Verified } from "./ui";
import type { Campaign } from "@/lib/types";

/** Cover photo, or a monotone panel with the category icon when there is none. */
export function Cover({ campaign, className, iconClass }: { campaign: Pick<Campaign, "id" | "coverUrl" | "category" | "title">; className?: string; iconClass?: string }) {
  if (campaign.coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={campaign.coverUrl} alt="" className={clsx("object-cover", className)} />;
  }
  const [a, b, ink] = toneOf(campaign.id);
  const { Icon } = category(campaign.category);
  return (
    <div className={clsx("relative grid place-items-center overflow-hidden", className)} style={{ background: `radial-gradient(120% 90% at 20% 10%, ${b} 0%, ${a} 70%)`, color: ink }} aria-hidden>
      <Icon className={iconClass ?? "h-14 w-14"} />
    </div>
  );
}

export function SaveButton({ id, className }: { id: string; className?: string }) {
  const { saved, toggleSave, signedIn } = useApp();
  const on = saved.includes(id);
  if (!signedIn) return null;
  return (
    <button
      aria-label={on ? "Remove bookmark" : "Bookmark campaign"} aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(id); }}
      className={clsx("grid h-[46px] w-[46px] place-items-center rounded-full border border-line bg-cream text-forest", className)}
    >
      <Heart key={String(on)} className={clsx("h-6 w-6", on && "animate-pop fill-current")} />
    </button>
  );
}

/** Explore list card: cover, title, college, progress. */
export function CampaignCard({ c }: { c: Campaign }) {
  const pct = progress(c.raisedCents, c.goalCents);
  return (
    <Link href={`/campaign/${c.id}`} className="pressable block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[20px]">
        <Cover campaign={c} className="h-full w-full" />
        <SaveButton id={c.id} className="absolute right-3 top-3" />
        <span className="absolute left-3 top-3 inline-flex h-[34px] items-center rounded-full border border-line bg-cream px-3 text-footnote text-forest">
          {category(c.category).short}
        </span>
      </div>
      <div className="mt-3">
        <h3 className="text-headline font-semibold leading-snug">{c.title}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-subhead text-charcoal-60">
          <span className="truncate">{c.student.name} · {c.college || "College student"}</span>
          {c.student.verified && <Verified className="h-[18px] w-[18px] shrink-0 text-forest" />}
        </p>
        <Progress value={pct} className="mt-3" />
        <p className="mt-2 text-subhead">
          <span className="font-semibold">{dollars(c.raisedCents)} raised</span>
          <span className="text-charcoal-60"> of {dollars(c.goalCents)}</span>
        </p>
      </div>
    </Link>
  );
}

/** Compact row for Saved, profiles and Fundraise. */
export function CampaignRow({ c, href, right }: { c: Campaign; href?: string; right?: React.ReactNode }) {
  const pct = progress(c.raisedCents, c.goalCents);
  return (
    <Link href={href ?? `/campaign/${c.id}`} className="row-card pressable flex items-center gap-3 rounded-[20px] border border-line p-4">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[14px]">
        <Cover campaign={c} className="h-full w-full" iconClass="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-semibold">{c.title}</p>
        <p className="truncate text-footnote text-charcoal-60">{dollars(c.raisedCents)} of {dollars(c.goalCents)} · {c.supporters} {c.supporters === 1 ? "supporter" : "supporters"}</p>
        <Progress value={pct} className="mt-2" />
      </div>
      {right}
    </Link>
  );
}

export const STATUS_LABEL: Record<Campaign["status"], string> = {
  draft: "Draft", pending: "In review", active: "Live", rejected: "Needs changes", closed: "Closed",
};
