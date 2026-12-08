"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { dollars } from "@/lib/categories";
import { Button, Sheet, Switch } from "./ui";
import { useCountUp } from "./motion";
import type { Campaign } from "@/lib/types";

const PRESETS = [1000, 2500, 5000, 10000];
const TIPS = [0, 5, 10, 15];

export function DonateSheet({ campaign, open, onClose, onDonated }: { campaign: Campaign; open: boolean; onClose: () => void; onDonated?: (cents: number) => void }) {
  const { donate, me, mode, signedIn } = useApp();
  const [amount, setAmount] = useState(2500);
  const [custom, setCustom] = useState("");
  const [tipPct, setTipPct] = useState(0);
  const [anonymous, setAnonymous] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setBusy(false); } }, [open]);

  const customOk = !custom || /^\d{1,5}(\.\d{1,2})?$/.test(custom);
  const cents = custom ? (customOk ? Math.round(parseFloat(custom) * 100) : 0) : amount;
  const tip = Math.round((cents * tipPct) / 100);
  const valid = cents >= 100 && cents <= 1000000;
  const first = campaign.student.name.split(" ")[0];
  const shown = useCountUp(valid ? cents + tip : 0, 0, 300);

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try { sessionStorage.setItem("fs:lastDonation", JSON.stringify({ campaignId: campaign.id, cents })); } catch {}
    const ok = await donate({ campaignId: campaign.id, amountCents: cents, tipCents: tip, anonymous: anonymous || !signedIn, message });
    setBusy(false);
    if (ok) { setMessage(""); setCustom(""); onClose(); onDonated?.(cents); }
  };

  return (
    <Sheet open={open} onClose={onClose} title={`Support ${first}`} detent="large">
      <div className="flex flex-col gap-6 px-4 pb-[calc(20px+var(--safe-bottom))] pt-2">
        <section>
          <h3 className="mb-2.5 text-headline font-semibold">Amount</h3>
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <button key={p} onClick={() => { setAmount(p); setCustom(""); }} aria-pressed={!custom && amount === p}
                className={clsx("h-[46px] rounded-full border text-body", !custom && amount === p ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
                {dollars(p)}
              </button>
            ))}
          </div>
          <label className="mt-2 flex h-[46px] items-center gap-1 rounded-full border border-line px-4">
            <span className="text-body text-charcoal-60">$</span>
            <input inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Other amount"
              className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Other amount in dollars" />
          </label>
          {custom && !valid && <p className="mt-1.5 text-footnote text-[#D92D20]">{customOk ? "Enter between $1 and $10,000." : "Enter an amount like 25 or 25.50."}</p>}
        </section>

        <section>
          <h3 className="text-headline font-semibold">Tip Fellowsheap (optional)</h3>
          <p className="mb-2.5 text-subhead text-charcoal-60">{first} receives your full donation, minus card processing. Tips keep the platform free for students.</p>
          <div className="grid grid-cols-4 gap-2">
            {TIPS.map((t) => (
              <button key={t} onClick={() => setTipPct(t)} aria-pressed={tipPct === t}
                className={clsx("h-[46px] rounded-full border text-body", tipPct === t ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
                {t === 0 ? "None" : `${t}%`}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2.5 text-headline font-semibold">Message (optional)</h3>
          <textarea value={message} onChange={(e) => setMessage(e.target.value.slice(0, 500))} rows={3}
            placeholder={`A few words of encouragement for ${first}`}
            className="w-full resize-none rounded-[20px] border border-line p-4 text-body outline-none placeholder:text-charcoal-60" />
        </section>

        {signedIn && (
          <div className="row-card flex min-h-[46px] items-center gap-3 rounded-[28px] border border-line p-4">
            <div className="flex-1">
              <div className="text-body">Donate anonymously</div>
              <div className="text-subhead text-charcoal-60">{anonymous ? "Your name won't be shown." : `Shown as ${me.name || "you"}.`}</div>
            </div>
            <Switch label="Donate anonymously" checked={anonymous} onChange={setAnonymous} />
          </div>
        )}

        <div className="rounded-[20px] border border-line p-4">
          <div className="flex justify-between text-body"><span>Donation</span><span>{valid ? dollars(cents) : "—"}</span></div>
          {tip > 0 && <div className="mt-1 flex justify-between text-body"><span>Tip</span><span>{dollars(tip)}</span></div>}
          <div className="mt-2 flex justify-between border-t border-line pt-2 text-headline font-semibold"><span>Total</span><span className="tabular-nums">{valid ? dollars(shown) : "—"}</span></div>
        </div>

        <Button onClick={submit} disabled={!valid || busy} className="w-full">{busy ? "One moment…" : `Donate ${valid ? dollars(cents + tip) : ""}`}</Button>

        <p className="text-center text-footnote text-charcoal-60">
          Donations are gifts to {first}, not to a charity, so they aren&apos;t tax-deductible. Donating never requires {first} to reply or stay in touch.
          {mode === "live" && me.testBilling ? " Payments are in test mode: no card is charged." : ""}
        </p>
      </div>
    </Sheet>
  );
}
