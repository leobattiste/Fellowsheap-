"use client";
import { posStyle } from "@/lib/photo";
import { FadeImg } from "@/components/motion";
import Link from "next/link";
import clsx from "clsx";
import { Heart } from "@/components/hi";
import { useApp } from "@/lib/store";
import { category, dollars } from "@/lib/categories";
import { toneOf } from "./ui";
import type { Campaign } from "@/lib/types";

/** Cover photo, or a monotone panel with the category icon when there is none. */
export function Cover({ campaign, className, iconClass }: { campaign: Pick<Campaign, "id" | "coverUrl" | "category" | "title"> & { status?: Campaign["status"] }; className?: string; iconClass?: string }) {
  if (campaign.coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <FadeImg src={campaign.coverUrl} alt="" style={posStyle(campaign.coverUrl)} className={clsx("object-cover", className)} />;
  }
  const [a, b, ink] = toneOf(campaign.id);
  const { Icon } = category(campaign.category);
  return (
    <div className={clsx("relative grid place-items-center overflow-hidden", className)} style={{ background: `radial-gradient(120% 90% at 20% 10%, ${b} 0%, ${a} 70%)`, color: ink }} aria-hidden>
      {campaign.status !== "draft" && <Icon className={iconClass ?? "h-14 w-14"} />}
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

/** Explore card: square cover on the left, details on the right. */
export function CampaignCard({ c }: { c: Campaign }) {
  return (
    <Link href={`/campaign/${c.id}`} className="pressable flex items-center gap-3.5 rounded-[20px] border border-line p-4 sm:block">
      <div className="aspect-square w-[113px] shrink-0 overflow-hidden rounded-[14px] sm:w-full">
        <Cover campaign={c} className="h-full w-full" iconClass="h-8 w-8" />
      </div>
      <div className="min-w-0 flex-1 sm:mt-3">
        <p className="truncate text-footnote text-charcoal-60">{category(c.category).name}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[18px] font-semibold leading-[24px]">{c.title}</h3>
        <p className="mt-0.5 truncate text-subhead text-charcoal-60">{c.student.name}{c.location ? ` · ${c.location}` : ""}</p>
        <p className="mt-1.5 text-subhead text-charcoal-60"><span className="font-semibold text-money">{dollars(c.raisedCents)}</span> of {dollars(c.goalCents)}</p>
      </div>
    </Link>
  );
}

/** Compact row for Saved, profiles and Fundraise. */
export function CampaignRow({ c, href, right }: { c: Campaign; href?: string; right?: React.ReactNode }) {
  return (
    <Link href={href ?? `/campaign/${c.id}`} className="row-card pressable flex items-center gap-3 rounded-[20px] border border-line p-4">
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[14px]">
        <Cover campaign={c} className="h-full w-full" iconClass="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-semibold">{c.title}</p>
        <p className="truncate text-footnote text-charcoal-60"><span className="font-semibold text-money">{dollars(c.raisedCents)}</span> of {dollars(c.goalCents)}</p>
      </div>
      {right}
    </Link>
  );
}

export const STATUS_LABEL: Record<Campaign["status"], string> = {
  draft: "Draft", pending: "In review", active: "Live", rejected: "Needs changes", closed: "Closed",
};
const STATUS_CLASS: Record<Campaign["status"], string> = {
  draft: "border-line text-forest", pending: "border-status-review text-status-review", active: "border-status-live text-status-live",
  rejected: "border-status-changes text-status-changes", closed: "border-status-closed text-status-closed",
};
/** Outlined status pill. Color carries the status; the label always says it in words. */
export function StatusPill({ status, className }: { status: Campaign["status"]; className?: string }) {
  return <span className={clsx("shrink-0 rounded-full border px-3 py-1 text-footnote", STATUS_CLASS[status], className)}>{STATUS_LABEL[status]}</span>;
}
