"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Plus, BadgeCheck, Compass, MessageCircle, UserCircle } from "@/components/hi";

const photo = "https://images.pexels.com/photos/32213304/pexels-photo-32213304/free-photo-of-diverse-group-of-students-holding-books-on-campus.jpeg?auto=compress&cs=tinysrgb&w=1600";
const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-8 lg:px-10";
const button = "pressable inline-flex min-h-[46px] items-center justify-center rounded-full border border-forest bg-forest px-6 py-2.5 text-body font-normal text-cream disabled:opacity-60";
const secondary = "pressable inline-flex min-h-[46px] items-center justify-center rounded-full border border-line bg-cream px-6 py-2.5 text-body font-normal text-forest";
const heading = "text-[clamp(34px,5vw,58px)] font-bold leading-[1.06] tracking-[-0.045em]";
const linkStyle = "underline decoration-line underline-offset-4 hover:decoration-forest";
const features = [
  { Icon: Compass, name: "Campaigns", description: "Discover campaigns from college students, learn about their stories, contribute toward their everyday needs, save campaigns for later and stay informed through fundraising updates." },
  { Icon: MessageCircle, name: "Messages", description: "Connect privately with students, offer words of encouragement, share advice and provide meaningful support beyond financial contributions." },
  { Icon: UserCircle, name: "Profiles", description: "Explore student profiles, learn about their educational journeys, follow their progress and stay connected with the people you support." },
];
const journeys = [
  { name: "For students", steps: [
    ["Create an account", "Sign up for free and verify your school email."],
    ["Create a campaign", "Share your story, explain what you need and set a fundraising goal."],
    ["Submit for review", "Submit your campaign for review and complete your payout setup."],
    ["Receive support", "Once giving opens and your campaign is published, share it, receive donations and keep supporters updated."],
  ] },
  { name: "For donors", steps: [
    ["Explore campaigns", "Discover students raising money for everyday necessities once Fellowsheap launches."],
    ["Choose a campaign", "Read their stories and learn what they need help with."],
    ["Make a donation", "When giving opens, contribute publicly or anonymously."],
    ["Stay connected", "Follow students, receive updates and offer encouragement."],
  ] },
];
const faqs = [
  ["What is Fellowsheap?", "A platform for college students to raise money for everyday necessities and connect with people who want to support them."],
  ["Who can start a campaign?", "College students aged 18 or older who meet our school-email verification requirements can submit campaigns for their own essential needs."],
  ["What can students raise money for?", "Food, housing, utilities, transportation, tuition and fees, school supplies, technology, healthcare, personal care, clothing, childcare and other essential needs."],
  ["When can I donate?", "Donations aren't open yet. Join the launch list and we'll email you when giving opens. We haven't announced a launch date."],
  ["How are campaigns reviewed?", "Students confirm access to their school email before submitting a campaign. Fellowsheap reviews campaigns before publication to check that they meet our fundraising guidelines. School-email verification does not independently confirm current enrollment or guarantee how funds will be used."],
  ["Where does my donation go, and what fees apply?", "When giving opens, payments will be handled by Stripe through the student's connected account. Students must complete Stripe's payout requirements. Fellowsheap does not charge students a platform fee; standard payment processing fees apply. Donors may choose to leave an optional tip to support Fellowsheap."],
  ["Can I support students without donating?", "Once the platform launches, you can share campaigns, follow students and send encouragement through private messages, subject to their preferences."],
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
    <div className="fellowsheap-home min-h-[100dvh] bg-cream text-charcoal">
      <style>{`.fellowsheap-home :focus-visible { outline: 2px solid #161616 !important; outline-offset: 4px; } .fellowsheap-home summary:focus-visible { border-radius: 4px; } .fellowsheap-home input:focus-visible { outline-offset: 2px; }`}</style>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-cream focus:p-3">Skip to content</a>
      <header className="pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[76px] items-center justify-between gap-3 border-b border-line"}>
          <Link href="/" aria-label="Fellowsheap home" className="shrink-0 text-[24px] leading-none sm:text-[30px]" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <div className="hidden items-center gap-6 lg:flex">
              { [["Why Fellowsheap", "#why"], ["Features", "#features"], ["How it works", "#how-it-works"], ["FAQs", "#faqs"]].map(([label, href]) => <a key={href} href={href} className="text-subhead hover:underline">{label}</a>) }
              <Link href={signedIn ? "/explore" : "/sign-in"} onClick={enter} className="text-subhead hover:underline">{signedIn ? "Open app" : "Sign in"}</Link>
            </div>
            <Link href={start} onClick={enter} className="pressable inline-flex min-h-[46px] items-center whitespace-nowrap rounded-full border border-line px-3 text-[14px] font-normal text-forest sm:px-5 sm:text-[16px]">Start a campaign</Link>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <section className={wrap + " grid items-center gap-9 pb-12 pt-10 sm:pb-16 sm:pt-16 lg:grid-cols-[1fr_1fr] lg:gap-14 lg:py-20"}>
          <div className="min-w-0">
            <h1 className="max-w-[650px] text-[clamp(47px,6.8vw,88px)] font-bold leading-[1.02] tracking-[-0.055em]">Help a student keep going.</h1>
            <p className="mt-5 max-w-[480px] text-[18px] leading-[1.55] text-charcoal-60 sm:text-[21px]">Help cover groceries, rent and books, so college students have more room to focus on their education.</p>
            <form id="launch-signup" onSubmit={submit} className="mt-7 max-w-[520px] scroll-mt-6" aria-busy={state === "loading"}>
              <label htmlFor="launch-email" className="mb-2 block text-[15px] font-medium">Email address</label>
              <div className="flex flex-col gap-2 xl:flex-row">
                <input id="launch-email" name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} disabled={state === "loading" || state === "success"} onChange={event => { setEmail(event.target.value); if (state === "error") { setState("idle"); setFeedback(""); setInvalid(false); } }} placeholder="you@example.com" aria-invalid={invalid} aria-describedby="launch-consent launch-note launch-feedback" className="min-h-[46px] w-full min-w-0 rounded-full border border-line bg-cream px-4 text-[16px] placeholder:text-charcoal-60 disabled:opacity-70" />
                <button type="submit" disabled={state === "loading" || state === "success"} className={button + " shrink-0"}>{state === "loading" ? "Joining…" : state === "success" ? "You're on the list" : "Get launch updates"}</button>
              </div>
              <p id="launch-feedback" role={state === "error" ? "alert" : "status"} aria-live={state === "error" ? "assertive" : "polite"} className={state === "error" ? "mt-3 text-[15px] text-status-changes" : state === "success" ? "mt-3 text-[15px] font-medium text-forest" : "sr-only"}>{feedback}</p>
              <p id="launch-note" className="mt-3 text-[14px] leading-6 text-charcoal-60">Donations aren’t open yet. We’ll email you when giving opens.</p>
              <p id="launch-consent" className="mt-1 text-[13px] leading-5 text-charcoal-60">By signing up, you agree to receive launch updates from Fellowsheap. <Link href="/legal/privacy" onClick={enter} className={linkStyle}>Privacy policy</Link>.</p>
            </form>
          </div>
          <figure className="min-w-0 overflow-hidden rounded-[14px] bg-sage-100">
            {/* Licensed stock campus photography, not Fellowsheap beneficiaries. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="College students holding books together on campus" width={1600} height={1067} fetchPriority="high" className="aspect-[5/4] w-full object-cover object-center sm:aspect-[4/3] lg:aspect-[4/5] lg:max-h-[650px]" />
          </figure>
        </section>

        <section id="why" className={wrap + " scroll-mt-6 py-12 sm:py-16"}>
          <div className="grid gap-6 border-t border-line pt-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            <h2 className={heading}>The essentials add up.</h2>
            <div className="space-y-4 text-[18px] leading-relaxed text-charcoal-60">
              <p>Everyday expenses shouldn&apos;t stand in the way of education. Groceries, housing, books and transportation are all part of getting through college.</p>
              <p>Fellowsheap gives students a dedicated place to ask for help with those costs and connect with people who want to see them succeed.</p>
            </div>
          </div>
        </section>

        <section id="features" className={wrap + " scroll-mt-6 py-12 sm:py-16"}>
          <div className="border-t border-line pt-12">
            <h2 className={heading + " max-w-[720px]"}>Different ways to support students.</h2>
            <p className="mt-4 max-w-[650px] text-[18px] leading-relaxed text-charcoal-60">Discover the people behind each campaign and offer support throughout their educational journey. Here&apos;s what you&apos;ll be able to do when Fellowsheap launches.</p>
            <div className="mt-8 grid gap-[10px] md:grid-cols-3">
              {features.map(({ Icon, name, description }) => <article key={name} className="flex flex-col gap-4 rounded-card border border-line p-6 sm:p-7">
                <div className="grid h-[46px] w-[46px] place-items-center rounded-full border border-line"><Icon aria-hidden="true" className="h-6 w-6" /></div>
                <div><h3 className="text-title1 font-semibold tracking-tight">{name}</h3><p className="mt-3 text-body leading-relaxed text-charcoal-60">{description}</p></div>
              </article>)}
            </div>
          </div>
        </section>

        <section id="how-it-works" className={wrap + " scroll-mt-6 py-12 sm:py-16"}>
          <div className="border-t border-line pt-12">
            <h2 className={heading + " max-w-[780px]"}>Giving and receiving support made simple.</h2>
            <div className="mt-8 grid gap-8 md:grid-cols-2 lg:gap-16">
              {journeys.map(({ name, steps }) => <article key={name} className="min-w-0">
                <h3 className="text-title1 font-semibold">{name}</h3>
                <ol className="mt-4 divide-y divide-line border-y border-line">{steps.map(([step, description], i) => <li key={step} className="flex items-start gap-4 py-5">
                  <span aria-hidden="true" className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full border border-line text-subhead tabular-nums">0{i+1}</span>
                  <div className="min-w-0 flex-1"><h4 className="text-title3 font-semibold">{step}</h4><p className="mt-1.5 text-body leading-relaxed text-charcoal-60">{description}</p></div>
                </li>)}</ol>
              </article>)}
            </div>
            <div className="mt-8 flex items-start gap-3 text-subhead leading-6 text-charcoal-60">
              <BadgeCheck aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-forest" />
              <p>Students verify their school email. Campaigns are reviewed before publication. Stripe will handle payments when giving opens.</p>
            </div>
          </div>
        </section>

        <section id="faqs" className={wrap + " py-12 sm:py-16"}>
          <div className="grid gap-7 border-t border-line pt-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:pt-16">
            <h2 className={heading}>Frequently asked questions.</h2>
            <div className="border-t border-line">{faqs.map(([question, answer]) => <details key={question} className="group border-b border-line"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium leading-6 [&::-webkit-details-marker]:hidden">{question}<Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-forest transition-transform group-open:rotate-45" /></summary><p className="pb-5 pr-7 text-[16px] leading-7 text-charcoal-60">{answer}</p></details>)}</div>
          </div>
        </section>

        <section className={wrap + " py-12 sm:py-16"}>
          <div className="flex flex-col items-start justify-between gap-6 rounded-card border border-line p-6 sm:p-9 lg:flex-row lg:items-center">
            <div><h2 className="text-[clamp(30px,4vw,46px)] font-semibold leading-tight tracking-[-0.04em]">Be among the first students on Fellowsheap.</h2><p className="mt-3 text-[17px] leading-6 text-charcoal-60">We&apos;re inviting college students to create and submit their campaigns ahead of our public launch. Sign up for free and tell us what you need support with.</p></div>
            <div className="flex w-full shrink-0 flex-wrap gap-2 lg:w-auto">
              <Link href={start} onClick={enter} className={button + " flex-1"}>Start a campaign</Link>
              <a href="#launch-signup" onClick={() => { if (state !== "success" && state !== "loading") document.getElementById("launch-email")?.focus({ preventScroll: true }); }} className={secondary + " flex-1 whitespace-nowrap"}>Get launch updates</a>
            </div>
          </div>
        </section>
      </main>
      <footer className={wrap + " pb-[calc(28px+var(--safe-bottom))] pt-2"}>
        <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div><Link href="/" className="inline-block text-[28px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link><p className="mt-2 text-[13px] text-charcoal-60">© 2026 Fellowsheap.</p></div>
          <nav aria-label="Footer" className="flex max-w-[650px] flex-wrap gap-x-5 gap-y-4 text-[14px] text-charcoal-60">{[["Help","/help"],["Start a campaign",start],[signedIn ? "Open app" : "Sign in",signedIn ? "/explore" : "/sign-in"],["Guidelines","/legal/guidelines"],["Terms","/legal/terms"],["Privacy","/legal/privacy"]].map(([label, href]) => <Link key={label} href={href} onClick={enter} className="hover:underline">{label}</Link>)}</nav>
        </div>
        <p className="mt-6 text-[12px] leading-5 text-charcoal-60">Campus photograph: <a href="https://www.pexels.com/photo/diverse-group-of-students-holding-books-on-campus-32213304/" className={linkStyle}>Yusuf Çelik / Pexels</a>. Illustrative stock photography.</p>
      </footer>
    </div>
  );
}
