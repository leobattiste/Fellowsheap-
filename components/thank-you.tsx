"use client";
import { Sheet, Button } from "./ui";
import { CheckDraw } from "./motion";
import { dollars } from "@/lib/categories";
import type { Campaign } from "@/lib/types";

/** Shown after a donation is confirmed. */
export function ThankYou({ campaign, amountCents, open, onClose }: { campaign: Campaign; amountCents: number | null; open: boolean; onClose: () => void }) {
  const first = campaign.student.name.split(" ")[0];
  const share = async () => {
    const url = `${location.origin}/campaign/${campaign.id}`;
    try {
      if (navigator.share) await navigator.share({ title: campaign.title, text: `I just supported ${first} on Fellowsheap.`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  return (
    <Sheet open={open} onClose={onClose} title="Thank you" hideTitle detent="auto">
      <div className="flex flex-col items-start px-4 pb-[calc(20px+var(--safe-bottom))] pt-2">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-money text-cream"><CheckDraw className="h-7 w-7" strokeWidth={2.4} /></span>
        <h2 className="mt-4 text-title1 font-bold">Thank you</h2>
        <p className="mt-1.5 text-body text-charcoal-60">
          {amountCents ? <>Your <span className="font-semibold text-money">{dollars(amountCents)}</span> donation is on its way to {first}.</> : <>Your donation is on its way to {first}.</>}
          {" "}Sharing the campaign is the next best way to help.
        </p>
        <Button className="mt-5 w-full" onClick={share}>Share campaign</Button>
        <Button variant="tinted" className="mt-2 w-full" onClick={onClose}>Done</Button>
      </div>
    </Sheet>
  );
}
