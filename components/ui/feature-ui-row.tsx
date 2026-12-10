"use client";

import * as React from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import clsx from "clsx";

const ease = [0.42, 0, 0, 1] as const;

/* ---------- odometer ---------- */

function Reel({ digit, lh, delay }: { digit: number; lh: number; delay: number }) {
  return (
    <span className="inline-block overflow-hidden align-top" style={{ height: lh }}>
      <motion.span className="flex flex-col" initial={{ y: 0 }} animate={{ y: -digit * lh }} transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay }}>
        {Array.from({ length: 10 }).map((_, d) => (
          <span key={d} className="block" style={{ height: lh, lineHeight: `${lh}px` }}>{d}</span>
        ))}
      </motion.span>
    </span>
  );
}

function Odometer({ value, size, run, prefix }: { value: number; size: number; run: boolean; prefix?: string }) {
  const lh = Math.round(size * 1.1);
  return (
    <span className="inline-flex tabular-nums" style={{ fontSize: size, height: lh, lineHeight: `${lh}px` }} role="img" aria-label={`${prefix ?? ""}${value}`}>
      <span aria-hidden className="inline-flex select-none">
        {prefix && <span>{prefix}</span>}
        {String(value).split("").map((c, i) => <Reel key={i} digit={run ? Number(c) : 0} lh={lh} delay={0.4 + i * 0.08} />)}
      </span>
    </span>
  );
}

function useShow() {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  return { ref, on: inView || !!reduce, reduce: !!reduce };
}

const rise = (on: boolean, delay = 0, y = 40) => ({
  initial: { opacity: 0, y },
  animate: on ? { opacity: 1, y: 0 } : {},
  transition: { duration: 0.9, ease, delay },
});

/* ---------- visuals ---------- */

export function CampaignVisual() {
  const { ref, on } = useShow();
  const rows = [["Groceries", "$180"], ["Textbooks", "$240"], ["Bus pass", "$80"]];
  return (
    <div ref={ref} className="relative mt-16 w-[min(380px,74vw)]">
      <motion.div {...rise(on, 0.2, 20)} className="absolute -right-2 -top-16 z-10 rounded-[16px] border border-line bg-cream px-5 py-3.5 md:-right-12">
        <div className="font-semibold"><Odometer value={420} size={36} run={on} prefix="$" /></div>
        <p className="mt-0.5 text-[14px] text-charcoal-60">raised of $500</p>
      </motion.div>
      <motion.div {...rise(on)} className="rounded-[20px] border border-line bg-cream p-5">
        <p className="text-[18px] font-semibold">Finals week essentials</p>
        <p className="text-[14px] text-charcoal-60">Nancy, nursing student</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-200">
          <motion.div className="h-full rounded-full bg-money" style={{ transformOrigin: "left" }} initial={{ scaleX: 0 }} animate={on ? { scaleX: 0.84 } : {}} transition={{ duration: 1.4, ease, delay: 0.5 }} />
        </div>
        <ul className="mt-4">
          {rows.map(([l, v], i) => (
            <motion.li key={l} {...rise(on, 0.4 + i * 0.1, 12)} className="flex items-center justify-between border-t border-line py-2.5 text-[16px]">
              <span className="text-charcoal-60">{l}</span><span>{v}</span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

export function MessagesVisual() {
  const { ref, on, reduce } = useShow();
  const [step, setStep] = React.useState(0);
  React.useEffect(() => {
    if (!on) return;
    if (reduce) { setStep(4); return; }
    const t = [700, 1500, 2600, 3400].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => t.forEach(clearTimeout);
  }, [on, reduce]);
  const bubble = "max-w-[78%] rounded-[20px] px-3.5 py-2 text-[16px]";
  return (
    <motion.div ref={ref} {...rise(on)} className="w-[min(400px,78vw)] rounded-[20px] border border-line bg-cream p-4">
      <div className="flex items-center gap-3 rounded-[16px] border border-line p-2.5">
        <span className="h-9 w-9 rounded-full" style={{ background: "linear-gradient(135deg,#3B5BDB,#7048E8)" }} />
        <div><p className="text-[16px] font-semibold leading-5">Jaylen</p><p className="text-[14px] text-charcoal-60">{step === 2 ? "typing…" : "In this chat now"}</p></div>
      </div>
      <div className="mt-3 flex min-h-[176px] flex-col gap-2">
        {step >= 1 && <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={clsx(bubble, "self-end bg-forest text-cream")}>Good luck on your exams this week!</motion.p>}
        {step === 2 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-[36px] items-center gap-1 self-start rounded-[20px] border border-line px-4">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal" />
          </motion.div>
        )}
        {step >= 3 && (
          <div className="flex flex-col items-start">
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={clsx(bubble, "border border-line")}>Thank you! That means a lot.</motion.p>
            {step >= 4 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5, duration: 0.5 }} className="-mt-1.5 ml-2 flex h-7 items-center rounded-full border border-line bg-cream px-2 text-[14px]">❤️</motion.span>}
          </div>
        )}
        {step >= 4 && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="self-end text-[14px] text-charcoal-60">Seen</motion.p>}
      </div>
    </motion.div>
  );
}

export function ProfileVisual() {
  const { ref, on, reduce } = useShow();
  const [following, setFollowing] = React.useState(false);
  React.useEffect(() => {
    if (!on) return;
    if (reduce) { setFollowing(true); return; }
    const t = setTimeout(() => setFollowing(true), 2200);
    return () => clearTimeout(t);
  }, [on, reduce]);
  return (
    <motion.div ref={ref} {...rise(on)} className="w-[min(360px,74vw)] rounded-[20px] border border-line bg-cream p-5">
      <div className="flex items-center gap-4">
        <span className="h-16 w-16 shrink-0 rounded-full" style={{ background: "linear-gradient(135deg,#E8590C,#D6336C)" }} />
        <div className="min-w-0">
          <p className="text-[18px] font-semibold leading-6">Nancy Jose</p>
          <p className="text-[14px] text-charcoal-60">@nancy10</p>
        </div>
      </div>
      <p className="mt-3 text-[16px] text-charcoal-60">Second-year nursing student working toward my RN.</p>
      <div className="mt-4 grid grid-cols-3 border-y border-line py-3 text-center">
        {[[3, "Campaigns"], [57, "Supporters"], [12, "Updates"]].map(([n, l]) => (
          <div key={l as string}><div className="font-semibold"><Odometer value={n as number} size={22} run={on} /></div><p className="text-[14px] text-charcoal-60">{l}</p></div>
        ))}
      </div>
      <motion.div layout className={clsx("mt-4 flex h-[46px] items-center justify-center rounded-full border text-[16px] transition-colors duration-300", following ? "border-line text-charcoal" : "border-forest bg-forest text-cream")}>
        {following ? "Following" : "Follow"}
      </motion.div>
    </motion.div>
  );
}

function useSteps(on: boolean, reduce: boolean, times: number[]) {
  const [step, setStep] = React.useState(0);
  React.useEffect(() => {
    if (!on) return;
    if (reduce) { setStep(times.length); return; }
    const t = times.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => t.forEach(clearTimeout);
  }, [on, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  return step;
}

function Tick({ on, delay }: { on: boolean; delay: number }) {
  return (
    <motion.span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest text-cream" initial={{ scale: 0 }} animate={on ? { scale: 1 } : {}}
      transition={{ type: "spring", bounce: 0.5, duration: 0.5, delay }}>
      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2l2.3 2.3 4.7-5" /></svg>
    </motion.span>
  );
}

export function StudentJourneyVisual() {
  const { ref, on, reduce } = useShow();
  const step = useSteps(on, reduce, [2600]);
  const rows = [["Account", "School email verified"], ["Campaign", "Story and goal added"], ["Review", "Approved"], ["Payouts", "Bank connected"]];
  return (
    <div ref={ref} className="relative mt-14 w-[min(380px,74vw)]">
      <motion.div {...rise(on, 0.2, 20)} className="absolute -right-2 -top-12 z-10 flex h-[46px] items-center gap-2 rounded-full border border-line bg-cream px-4 text-[16px] md:-right-10">
        <span className={clsx("h-2.5 w-2.5 rounded-full transition-colors duration-500", step ? "bg-money" : "bg-clay")} />
        {step ? "Live" : "In review"}
      </motion.div>
      <motion.div {...rise(on)} className="rounded-[20px] border border-line bg-cream p-5">
        <p className="text-[18px] font-semibold">Finals week essentials</p>
        <p className="text-[14px] text-charcoal-60">Nancy Jose, nursing student</p>
        <ul className="mt-3">
          {rows.map(([l, v], i) => (
            <motion.li key={l} {...rise(on, 0.35 + i * 0.09, 12)} className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-[16px]">
              <span className="flex items-center gap-2.5"><Tick on={on} delay={0.9 + i * 0.35} />{l}</span>
              <span className="text-charcoal-60">{v}</span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

export function DonorJourneyVisual() {
  const { ref, on, reduce } = useShow();
  const step = useSteps(on, reduce, [1100, 2200, 3200]);
  const amounts = [10, 25, 50];
  return (
    <motion.div ref={ref} {...rise(on)} className="w-[min(380px,78vw)] rounded-[20px] border border-line bg-cream p-5">
      <p className="text-[18px] font-semibold">Support Nancy</p>
      <p className="text-[14px] text-charcoal-60">Finals week essentials</p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {amounts.map((a) => (
          <span key={a} className={clsx("flex h-[46px] items-center justify-center rounded-full border text-[16px] transition-colors duration-300", step >= 1 && a === 25 ? "border-forest bg-forest text-cream" : "border-line")}>${a}</span>
        ))}
      </div>
      <div className="mt-3 flex h-[46px] items-center justify-between rounded-full border border-line px-4 text-[16px]">
        <span>Give anonymously</span>
        <span className={clsx("relative h-6 w-10 rounded-full transition-colors duration-300", step >= 2 ? "bg-forest" : "bg-cream-200")}>
          <span className={clsx("absolute top-0.5 h-5 w-5 rounded-full border border-line bg-cream transition-all duration-300", step >= 2 ? "left-[18px]" : "left-0.5")} />
        </span>
      </div>
      <div className={clsx("mt-3 flex h-[46px] items-center justify-center rounded-full border text-[16px] transition-colors duration-300", step >= 3 ? "border-line text-charcoal" : "border-forest bg-forest text-cream")}>
        {step >= 3 ? "Thank you for your support" : `Donate${step >= 1 ? " $25" : ""}`}
      </div>
    </motion.div>
  );
}

/* ---------- row ---------- */

export interface FeatureUIRowProps {
  title: string;
  body: React.ReactNode;
  visual: React.ReactNode;
  /** put the visual on the left on wide screens */
  reverse?: boolean;
  className?: string;
}

/** Light gray bordered panel that holds an animated mock. */
export function VisualPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div aria-hidden className={clsx("relative flex w-full items-center justify-center overflow-hidden rounded-[20px] border border-line bg-cream-200 px-5 py-14 md:aspect-[7/5] md:py-0", className)}>{children}</div>;
}

export function FeatureUIRow({ title, body, visual, reverse, className }: FeatureUIRowProps) {
  return (
    <div className={clsx("grid w-full items-center gap-8 md:gap-14", reverse ? "md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", className)}>
      <div className={clsx("max-w-[460px]", reverse && "md:order-2")}>
        <h3 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em]">{title}</h3>
        {typeof body === "string" ? <p className="mt-3 text-[18px] leading-[1.6] text-charcoal-60">{body}</p> : <div className="mt-3">{body}</div>}
      </div>
      <div aria-hidden className={clsx("relative flex w-full items-center justify-center overflow-hidden rounded-[20px] border border-line bg-cream-200 px-5 py-14 md:aspect-[7/5] md:py-0", reverse && "md:order-1")}>
        {visual}
      </div>
    </div>
  );
}

export default FeatureUIRow;
