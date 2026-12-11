"use client";
import Link from "next/link";
import { Portrait } from "@/components/ui";
import { categoryOf } from "@/lib/services";
import { priceLabel, type Service } from "@/lib/services-api";

/** Bordered card for a service: photo (or the student's portrait), category, title, student, price and rating. */
export function ServiceCard({ s, hideStudent }: { s: Service; hideStudent?: boolean }) {
  const st = s.student;
  return (
    <Link href={`/service/${s.id}`} className="pressable flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-line">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200">
        {s.photos[0]
          ? <img src={s.photos[0]} alt="" className="h-full w-full object-cover" loading="lazy" />
          : st && <Portrait person={{ id: st.id, name: st.name, avatarUrl: st.avatarUrl }} className="h-full w-full" initialsClass="text-[44px]" />}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-subhead text-charcoal-60">{categoryOf(s.category)?.short}{s.subcategory ? ` · ${s.subcategory}` : ""}</p>
        <h3 className="mt-0.5 line-clamp-2 text-headline font-semibold">{s.title}</h3>
        {!hideStudent && st && <p className="mt-1 truncate text-body text-charcoal-60">{st.name}{st.college ? `, ${st.college}` : ""}</p>}
        <p className="truncate text-subhead text-charcoal-60">{s.distanceMiles != null && s.delivery.includes("in_person") ? `${s.distanceMiles < 1 ? "Under 1" : s.distanceMiles} mi away` : s.delivery.includes("in_person") && s.city ? `${s.city}${s.state ? `, ${s.state}` : ""}` : ""}{s.delivery.includes("remote") ? `${s.delivery.includes("in_person") ? " · " : ""}Remote` : ""}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-body">
          <span className="font-semibold">{priceLabel(s)}</span>
          <span className="text-charcoal-60">{s.reviews > 0 && s.rating != null ? `★ ${s.rating.toFixed(1)} (${s.reviews})` : "New"}</span>
        </div>
      </div>
    </Link>
  );
}
