"use client";
import { useState } from "react";
import clsx from "clsx";
import { Check, Search, MessageCircle, CalendarCheck, Heart, Star } from "lucide-react";
import { useApp } from "@/lib/store";
import { PRICING } from "@/lib/demo-data";
import { Button } from "./ui";

export function MembershipPitch({ onDone, compact }: { onDone?: () => void; compact?: boolean }) {
  const { subscribe, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<"annual" | "monthly">("annual");
  const saving = Math.round((1 - PRICING.annual.price / (PRICING.monthly.price * 12)) * 100);

  return (
    <div className="px-5">
      {!compact && (
        <div className="pt-2 text-center">
          <div className="font-serif text-[30px] font-semibold leading-9">Make time for good company.</div>
          <p className="mx-auto mt-2 max-w-[300px] text-subhead text-charcoal-60">Membership unlocks the whole marketplace. Bookings are paid separately, straight to the Fellow.</p>
        </div>
      )}
      <ul className="mt-6 space-y-3.5">
        {[
          [Search, "See every full profile"],
          [MessageCircle, "Message Fellows before you book"],
          [CalendarCheck, "Book in person, video or voice"],
          [Heart, "Save Fellows for later"],
          [Star, "Leave reviews after sessions"],
        ].map(([Icon, t]) => {
          const I = Icon as typeof Search;
          return (
            <li key={t as string} className="flex items-center gap-3 text-body">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-forest/10 text-forest"><I className="h-[17px] w-[17px]" /></span>
              {t as string}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid gap-2.5" role="radiogroup" aria-label="Plan">
        {(["annual", "monthly"] as const).map((p) => {
          const on = plan === p;
          const P = PRICING[p];
          return (
            <button key={p} role="radio" aria-checked={on} onClick={() => setPlan(p)}
              className={clsx("pressable flex items-center gap-3 rounded-[20px] bg-white p-4 text-left transition-shadow",
                on ? "shadow-[inset_0_0_0_2px_#161616]" : "shadow-[inset_0_0_0_.5px_rgba(36,36,36,.18)]")}>
              <span className={clsx("grid h-6 w-6 place-items-center rounded-full", on ? "bg-forest text-cream" : "shadow-[inset_0_0_0_1.5px_rgba(36,36,36,.25)]")}>
                {on && <Check className="h-4 w-4" strokeWidth={3} />}
              </span>
              <span className="flex-1">
                <span className="flex items-center gap-2 text-headline">
                  {P.label}
                  {p === "annual" && <span className="rounded-full bg-clay/25 px-2 py-0.5 text-caption font-semibold text-[#5A5A5A]">Save {saving}%</span>}
                </span>
                <span className="text-footnote text-charcoal-60">
                  {p === "annual" ? `$${(P.price / 12).toFixed(2)}/month, billed yearly` : "Cancel anytime"}
                </span>
              </span>
              <span className="text-headline tabular-nums">${P.price}<span className="text-footnote font-normal text-charcoal-60">/{P.period === "month" ? "mo" : "yr"}</span></span>
            </button>
          );
        })}
      </div>

      <Button className="mt-5 w-full" disabled={busy} onClick={async () => { setBusy(true); const ok = await subscribe(plan); setBusy(false); if (ok) { showToast("Membership active"); onDone?.(); } }}>
        Start {PRICING[plan].label.toLowerCase()} membership
      </Button>
      <p className="mt-3 text-center text-caption text-charcoal-60">
        Test mode: membership starts without a charge until Stripe Billing is approved and connected.</p>
    </div>
  );
}
