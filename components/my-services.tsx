"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui";
import { VerifySheet } from "@/components/verify-sheet";
import { categoryOf, DELIVERY } from "@/lib/services";
import { availabilityLabel, browseServices, priceLabel, setServiceStatus, type Service, serviceHref } from "@/lib/services-api";

const STATUS: Record<Service["status"], string> = { draft: "Draft", review: "In review", active: "Live", paused: "Paused", removed: "Removed" };

export function MyServices() {
  const { me, signedIn, showToast } = useApp();
  const [items, setItems] = useState<Service[] | null>(null);
  const [verify, setVerify] = useState(false);

  const load = useCallback(async () => {
    if (!me.id) return;
    try { setItems(await browseServices({ studentId: me.id })); } catch (e) { showToast((e as Error).message); setItems([]); }
  }, [me.id, showToast]);
  useEffect(() => { load(); }, [load]);

  if (!signedIn) return <p className="px-4 text-body text-charcoal-60"><Link href="/sign-in" className="underline underline-offset-4">Sign in</Link> to offer services.</p>;

  if (!me.student) return (
    <div className="px-4">
      <div className="max-w-[560px]">
        <h2 className="text-title3 font-semibold">Verify you&apos;re a student</h2>
        <p className="mt-1 text-body text-charcoal-60">Students verify a school email before listing services. It takes a minute.</p>
        <Button className="mt-4 w-full sm:w-fit" onClick={() => setVerify(true)}>{me.pendingCodeEmail ? "Enter your code" : "Verify school email"}</Button>
      </div>
      <VerifySheet open={verify} onClose={() => setVerify(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
    </div>
  );

  const toggle = async (s: Service) => {
    try {
      const st = await setServiceStatus(s, s.status === "active" || s.status === "review" ? "paused" : "active");
      setItems((l) => l?.map((x) => (x.id === s.id ? { ...x, status: st } : x)) ?? null);
      showToast(st === "paused" ? "Paused" : st === "review" ? "Sent for review" : "Live");
    } catch (e) { showToast((e as Error).message); }
  };

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3 px-4">
        <p className="text-body text-charcoal-60">What you offer, your prices and when you&apos;re free.</p>
        <Link href="/dashboard/services/edit" className="pressable inline-flex h-[46px] shrink-0 items-center rounded-full bg-forest px-5 text-body text-cream">Add service</Link>
      </div>

      {items === null ? (
        <div className="mt-4 space-y-2.5 px-4">{[0, 1].map((i) => <div key={i} className="h-[112px] animate-pulse rounded-[20px] bg-cream-200" />)}</div>
      ) : items.length === 0 ? (
        <div className="mt-6 px-4">
          <h2 className="text-title3 font-semibold">No services yet</h2>
          <p className="mt-1 max-w-[520px] text-body text-charcoal-60">Add your first service: pick a category, set a price and choose when you&apos;re available. You can offer as many as you like.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 px-4">
          {items.map((s) => (
            <div key={s.id} className="rounded-[20px] border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-subhead text-charcoal-60">{categoryOf(s.category)?.name}{s.subcategory ? ` · ${s.subcategory}` : ""}</p>
                  <h3 className="mt-0.5 text-headline font-semibold">{s.title}</h3>
                </div>
                <span className="shrink-0 rounded-full border border-line px-3 py-1 text-subhead">{STATUS[s.status]}</span>
              </div>
              <p className="mt-2 text-body">{priceLabel(s)} <span className="text-charcoal-60">· {s.delivery.map((d) => DELIVERY.find(([v]) => v === d)?.[1]).join(" or ")} · {availabilityLabel(s.availability)}</span></p>
              <div className="mt-3 flex gap-2">
                <Link href={`/dashboard/services/edit?id=${s.id}`} className="pressable inline-flex h-[40px] items-center rounded-full border border-line px-4 text-body">Edit</Link>
                {s.status !== "draft" && <button type="button" onClick={() => toggle(s)} className="pressable inline-flex h-[40px] items-center rounded-full border border-line px-4 text-body">{s.status === "paused" ? "Resume" : "Pause"}</button>}
                {s.status === "active" && <Link href={serviceHref(s)} className="pressable inline-flex h-[40px] items-center rounded-full border border-line px-4 text-body">View</Link>}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 px-4 text-subhead text-charcoal-60">Services with a subcategory you add yourself are reviewed before they go live. Only lawful, non-sexual services; companionship is platonic and in public places.</p>
    </div>
  );
}
