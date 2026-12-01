"use client";
import Link from "next/link";
import clsx from "clsx";
import { Heart, Video } from "lucide-react";
import { useApp } from "@/lib/store";
import type { Fellow } from "@/lib/types";
import { activityName } from "@/lib/demo-data";
import { Portrait, Stars, Verified } from "./ui";

export function SaveButton({ id, className }: { id: string; className?: string }) {
  const { saved, toggleSave, showToast } = useApp();
  const on = saved.includes(id);
  return (
    <button
      aria-label={on ? "Remove from Saved" : "Save"} aria-pressed={on}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(id); showToast(on ? "Removed from Saved" : "Saved"); }}
      className={clsx("material-dark grid h-9 w-9 place-items-center rounded-full text-white", className)}
    >
      <Heart key={String(on)} className={clsx("h-[18px] w-[18px]", on && "animate-pop fill-clay text-clay")} strokeWidth={2.2} />
    </button>
  );
}

export const lowestRate = (f: Fellow) => {
  const rates = [f.meeting.includes("in_person") ? f.rateInPerson : 0, f.meeting.some((m) => m !== "in_person") ? f.rateOnline : 0].filter(Boolean);
  return Math.min(...rates);
};

export function FellowTile({ f }: { f: Fellow }) {
  const onlineOnly = !f.meeting.includes("in_person");
  return (
    <Link href={`/fellow/${f.id}`} className="pressable block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-sage">
        <Portrait fellow={f} className="h-full w-full" initialsClass="text-[52px]" />
        <SaveButton id={f.id} className="absolute right-2.5 top-2.5" />
        {onlineOnly && (
          <span className="material-dark absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-1 text-caption font-semibold text-white">
            <Video className="h-3 w-3" /> Online
          </span>
        )}
      </div>
      <div className="px-1 pt-2">
        <div className="flex items-center gap-1">
          <span className="truncate text-headline">{f.displayName}</span>
          {f.verified && <Verified className="h-4 w-4" />}
        </div>
        <div className="truncate text-footnote text-charcoal-60">
          {onlineOnly ? "Online" : `${f.city}${f.distanceMi !== undefined ? `, ${f.distanceMi < 10 ? f.distanceMi.toFixed(1) : Math.round(f.distanceMi)} mi` : ""}`}
        </div>
        <div className="mt-0.5 flex items-center justify-between text-footnote">
          <span><span className="font-semibold">${lowestRate(f)}</span><span className="text-charcoal-60">/hr</span></span>
          {f.reviewCount > 0 && <Stars value={f.rating} size={12} />}
        </div>
      </div>
    </Link>
  );
}

export function FellowFeature({ f }: { f: Fellow }) {
  return (
    <Link href={`/fellow/${f.id}`} className="pressable relative block h-[300px] w-[250px] shrink-0 snap-start overflow-hidden rounded-card">
      <Portrait fellow={f} className="h-full w-full" initialsClass="text-[64px]" />
      <SaveButton id={f.id} className="absolute right-3 top-3" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-4 pt-16 text-white">
        <div className="flex items-center gap-1.5">
          <span className="text-title3 font-semibold">{f.displayName}</span>
          {f.verified && <Verified className="h-[18px] w-[18px] [&>path:first-child]:fill-white" />}
        </div>
        <div className="text-footnote text-white/80">{f.activities.slice(0, 2).map(activityName).join(" and ")}</div>
        <div className="mt-2 flex items-center justify-between text-subhead">
          <span className="font-semibold">From ${lowestRate(f)}/hr</span>
          {f.reviewCount > 0 && <span className="text-white/90"><Stars value={f.rating} /></span>}
        </div>
      </div>
    </Link>
  );
}
