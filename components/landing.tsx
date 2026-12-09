"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Plus, BadgeCheck, ChevronRight } from "@/components/hi";

const photo = "https://images.pexels.com/photos/32213304/pexels-photo-32213304/free-photo-of-diverse-group-of-students-holding-books-on-campus.jpeg?auto=compress&cs=tinysrgb&w=1600";
const wrap = "mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-12";
const button = "inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2F5141] px-6 py-3 text-[16px] font-normal leading-6 text-white transition-colors hover:bg-[#244034] disabled:opacity-60";
const heading = "text-[clamp(34px,5vw,58px)] font-semibold leading-[1.06] tracking-[-0.045em]";
const linkStyle = "underline decoration-[#A3AA9F] underline-offset-4 hover:decoration-[#2F5141]";
const steps = [
  ["Discover a need", "Explore student campaigns and learn what each student needs help with."],
  ["Give support", "When giving opens, contribute toward the essentials that help a student keep going."],
  ["Follow their progress", "Stay connected through campaign updates and offer encouragement along the way."],
];
const faqs = [
  ["When can I donate?", "Donations aren't open yet. Join the launch list and we'll email you when giving opens. We haven't announced a launch date."],
  ["How are campaigns reviewed?", "Students confirm access to their school email before submitting a campaign. Fellowsheap reviews campaigns before publication to check that they meet our fundraising guidelines. School-email verification does not independently confirm current enrollment or guarantee how funds will be used."],
  ["Where does my donation go, and what fees apply?", "When giving opens, payments will be handled by Stripe through the student's connected account. Students must complete Stripe's payout requirements. Fellowsheap does not charge students a platform fee; standard payment processing fees apply. Donors may choose to leave an optional tip to support Fellowsheap."],
  ["Are contributions tax-deductible?", "No. Contributions are personal gifts to students, not tax-deductible charitable donations."],
];

export function Landing() {
  const { signedIn, finishOnboarding } = useApp();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [invalid, setInvalid] = useState(false);
  const start = signedIn ? "/fundraise" : "/sign-in?mode=up";
  const enter = () => finishOnboarding();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "loading") return;
    setInvalid(false);
    setFeedback("");
    setState("loading");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        setInvalid(response.status === 400);
        setFeedback(result?.error || "We couldn't save your email. Please try again.");
        setState("error");
        return;
      }
      setState("success");
      setFeedback("You're on the list. We'll email you when giving opens.");
    } catch {
      setState("error");
      setFeedback("We couldn't save your email. Please check your connection and try again.");
    }
  }

  return (
    <div className="fellowsheap-home min-h-[100dvh] bg-[#F7F5EF] text-[#1A1A1A]">
      <style>{`.fellowsheap-home :focus-visible { outline: 2px solid #2F5141 !important; outline-offset: 4px; } .fellowsheap-home summary:focus-visible { border-radius: 4px; } .fellowsheap-home input:focus-visible { outline-offset: 2px; }`}</style>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-[#F7F5EF] focus:p-3">Skip to content</a>
      <header className="pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[76px] items-center justify-between gap-3 border-b border-[#D8D8CF]"}>
          <Link href="/" aria-label="Fellowsheap home" className="shrink-0 text-[28px] leading-none sm:text-[34px]" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <a href="#how-it-works" className="hidden text-[15px] hover:underline sm:inline">How it works</a>
            <Link href={start} onClick={enter} className="inline-flex min-h-[46px] items-center whitespace-nowrap text-[14px] text-[#2F5141] hover:underline sm:text-[16px]">Start a campaign</Link>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <section className={wrap + " grid items-center gap-9 pb-12 pt-10 sm:pb-16 sm:pt-16 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:py-20"}>
          <div className="min-w-0">
            <h1 className="max-w-[650px] text-[clamp(47px,6.8vw,88px)] font-semibold leading-[0.98] tracking-[-0.055em]">Help a student keep going.</h1>
            <p className="mt-5 max-w-[480px] text-[18px] leading-[1.55] text-[#424940] sm:text-[21px]">Help cover groceries, rent and books, so college students have more room to focus on their education.</p>
            <form id="launch-signup" onSubmit={submit} className="mt-7 max-w-[520px] scroll-mt-6" aria-busy={state === "loading"}>
              <label htmlFor="launch-email" className="mb-2 block text-[15px] font-medium">Email address</label>
              <div className="flex flex-col gap-2 xl:flex-row">
                <input id="launch-email" name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} disabled={state === "loading" || state === "success"} onChange={event => { setEmail(event.target.value); if (state === "error") { setState("idle"); setFeedback(""); setInvalid(false); } }} placeholder="you@example.com" aria-invalid={invalid} aria-describedby="launch-consent launch-note launch-feedback" className="min-h-[48px] w-full min-w-0 rounded-full border border-[#A4A99F] bg-white px-4 text-[16px] placeholder:text-[#626A60] disabled:opacity-70" />
                <button type="submit" disabled={state === "loading" || state === "success"} className={button + " shrink-0"}>{state === "loading" ? "Joining…" : state === "success" ? "You're on the list" : "Get launch updates"}</button>
              </div>
              <p id="launch-feedback" role={state === "error" ? "alert" : "status"} aria-live={state === "error" ? "assertive" : "polite"} className={state === "error" ? "mt-3 text-[15px] text-[#8B2D24]" : state === "success" ? "mt-3 text-[15px] font-medium text-[#2F5141]" : "sr-only"}>{feedback}</p>
              <p id="launch-note" className="mt-3 text-[14px] leading-6 text-[#424940]">Donations aren’t open yet. We’ll email you when giving opens.</p>
              <p id="launch-consent" className="mt-1 text-[13px] leading-5 text-[#50594E]">By signing up, you agree to receive launch updates from Fellowsheap. <Link href="/legal/privacy" onClick={enter} className={linkStyle}>Privacy policy</Link>.</p>
            </form>
          </div>
          <figure className="min-w-0 overflow-hidden rounded-card bg-[#E5E3D9]">
            {/* Licensed stock campus photography, not Fellowsheap beneficiaries. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="College students holding books together on campus" width={1600} height={1067} fetchPriority="high" className="aspect-[5/4] w-full object-cover object-center sm:aspect-[4/3] lg:aspect-[4/5] lg:max-h-[650px]" />
          </figure>
        </section>

        <section id="how-it-works" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div className="grid gap-7 border-t border-[#D8D8CF] pt-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:pt-16">
            <div><h2 className={heading}>The essentials add up.</h2><p className="mt-5 max-w-[470px] text-[18px] leading-[1.65] text-[#424940]">Groceries, housing, books and transportation are part of getting through college. Fellowsheap gives students a place to ask for help with those everyday costs.</p></div>
            <ol className="divide-y divide-[#D8D8CF] border-y border-[#D8D8CF]">{steps.map(([name, description], index) => <li key={name} className="flex items-start gap-4 py-6 sm:gap-6"><span aria-hidden="true" className="pt-0.5 text-[16px] tabular-nums text-[#2F5141]">0{index + 1}</span><div className="min-w-0 flex-1"><h3 className="text-[23px] font-semibold leading-tight tracking-[-0.025em]">{name}</h3><p className="mt-2 text-[16px] leading-6 text-[#424940]">{description}</p></div><ChevronRight aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-[#2F5141]" /></li>)}</ol>
          </div>
          <div className="mt-9 flex items-start gap-3 border-t border-[#D8D8CF] pt-6 text-[15px] leading-6 text-[#424940]">
            <BadgeCheck aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[#2F5141]" />
            <p>Students verify their school email. Campaigns are reviewed before publication. Stripe will handle payments when giving opens.</p>
          </div>
        </section>

        <section id="faqs" className={wrap + " py-12 sm:py-16"}>
          <div className="grid gap-7 border-t border-[#D8D8CF] pt-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:pt-16">
            <h2 className={heading}>Frequently asked questions.</h2>
            <div className="border-t border-[#D8D8CF]">{faqs.map(([question, answer]) => <details key={question} className="group border-b border-[#D8D8CF]"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium leading-6 [&::-webkit-details-marker]:hidden">{question}<Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-[#2F5141] transition-transform group-open:rotate-45" /></summary><p className="pb-5 pr-7 text-[16px] leading-7 text-[#424940]">{answer}</p></details>)}</div>
          </div>
        </section>

        <section className={wrap + " py-12 sm:py-16"}>
          <div className="flex flex-col items-start justify-between gap-6 border-y border-[#D8D8CF] py-10 sm:items-center lg:flex-row">
            <div><h2 className="text-[clamp(30px,4vw,46px)] font-semibold leading-tight tracking-[-0.04em]">A little help can go a long way.</h2><p className="mt-3 text-[17px] leading-6 text-[#424940]">Join us when Fellowsheap opens for giving.</p></div>
            <a href="#launch-signup" onClick={() => { if (state !== "success" && state !== "loading") document.getElementById("launch-email")?.focus({ preventScroll: true }); }} className={button + " shrink-0"}>Get launch updates</a>
          </div>
        </section>
      </main>
      <footer className={wrap + " pb-[calc(28px+var(--safe-bottom))] pt-2"}>
        <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div><Link href="/" className="inline-block text-[28px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link><p className="mt-2 text-[13px] text-[#50594E]">© 2026 Fellowsheap.</p></div>
          <nav aria-label="Footer" className="flex max-w-[650px] flex-wrap gap-x-5 gap-y-4 text-[14px] text-[#424940]">{[["Help","/help"],["Start a campaign",start],[signedIn ? "Open app" : "Sign in",signedIn ? "/explore" : "/sign-in"],["Guidelines","/legal/guidelines"],["Terms","/legal/terms"],["Privacy","/legal/privacy"]].map(([label, href]) => <Link key={label} href={href} onClick={enter} className="hover:underline">{label}</Link>)}</nav>
        </div>
        <p className="mt-6 text-[12px] leading-5 text-[#50594E]">Campus photograph: <a href="https://www.pexels.com/photo/diverse-group-of-students-holding-books-on-campus-32213304/" className={linkStyle}>Yusuf Çelik / Pexels</a>. Illustrative stock photography.</p>
      </footer>
    </div>
  );
}
