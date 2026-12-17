"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Hero04 } from "@/components/ui/hero-04";
import { ScrollCarousel } from "@/components/ui/scroll-carousel";
import { FeatureUIRow, ServicesVisual, MessagesVisual, ProfileVisual, VisualPanel, StudentJourneyVisual, ClientJourneyVisual } from "@/components/ui/feature-ui-row";
import { Plus, ChevronRight } from "@/components/hi";
import { ACTIVITY_CATEGORIES } from "@/lib/companions-catalog";

const photo = "https://images.pexels.com/photos/6456303/pexels-photo-6456303.jpeg?auto=compress&cs=tinysrgb&w=1600";
const wrap = "mx-auto w-full max-w-[1200px] lg:max-w-none px-5 sm:px-8 lg:px-12";
const button = "pressable inline-flex min-h-[46px] items-center justify-center rounded-full border border-forest bg-forest px-6 py-2.5 text-body font-normal text-cream disabled:opacity-60";
const heading = "text-[35px] md:text-[45px] font-semibold leading-[1.1] tracking-[-0.04em]";
const linkStyle = "underline decoration-forest underline-offset-4 hover:decoration-forest";
const features = [
  { name: "Partners", visual: <ServicesVisual />, description: "Browse ID-verified partners by workout and sport, from strength training and leg day to running, yoga and pickleball. Compare rates, availability and reviews before you book." },
  { name: "Messages", visual: <MessagesVisual />, description: "Talk with your partner before and after you book: agree on the gym, the time and the plan, and keep everything in one place." },
  { name: "Profiles", visual: <ProfileVisual />, description: "See who you'll train with: their school, interests, languages, reviews, and the workouts, sports and meeting methods they offer." },
];
const useCases = ACTIVITY_CATEGORIES.map((c) => [c.name, c.activities.slice(0, 4).join(", ") + (c.activities.length > 4 ? " and more." : ".")]);
const journeys = [
  { name: "For students", steps: [
    ["Create your profile", "Sign up free. To be a partner, verify your ID and pay a one-time $49 fee."],
    ["Set up your partner profile", "Pick your workouts and sports, how you meet and your hourly rates, and when you're free."],
    ["Get booked and paid", "Accept requests, one time or weekly, and get paid to your bank."],
  ] },
  { name: "For clients", steps: [
    ["Find a partner", "Browse by workout, location, meeting method, availability and reviews."],
    ["Book and pay", "Pick a workout, a time and one time or weekly. You pay when your partner accepts."],
    ["Review", "Mark the booking complete and leave a review to help others."],
  ] },
];
const faqs = [
  ["What is Rent a Fitness Partner?", "A marketplace for fitness partners. Book an ID-verified partner to lift, run, take a class or play a sport with you, in person or on a video call."],
  ["Who can be a partner?", "Anyone 18 or older who passes an ID check and pays a one-time $49 fee."],
  ["What can I book a partner for?", "31 workouts and sports across 5 categories: gym training, cardio and endurance, classes and mobility, sports and outdoors, and motivation and accountability."],
  ["Are partners personal trainers?", "No. Partners are training buddies who work out alongside you, spot you and keep you accountable. They don't give medical, injury or diet advice."],
  ["What isn't allowed?", "Anything romantic, sexual or illegal, coaching or medical advice presented as professional, and meeting anywhere other than a gym, park or other public place."],
  ["How does payment work?", "You pay through Stripe when the student accepts your request. The money is held until you mark the booking complete, then paid to the student in full. Weekly bookings charge each session. No booking fees."],
  ["Can I cancel?", "Yes, before it starts. If you've already paid, the payment is refunded. Weekly bookings can be stopped anytime."],
  ["When does it launch?", "We haven't announced a launch date. Join the launch list and we'll email you when booking opens."],
];

export function Landing() {
  const { signedIn, finishOnboarding } = useApp();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [invalid, setInvalid] = useState(false);
  const start = signedIn ? "/dashboard?tab=companion" : "/sign-in?mode=up";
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
      setFeedback("You're on the list. We'll email you when booking opens.");
    } catch {
      setState("error");
      setFeedback("We couldn't save your email. Please check your connection and try again.");
    }
  }

  const footerLinks: { title: string; links: [string, string][] }[] = [
    { title: "Rent a Fitness Partner", links: [["How it works", "/#how-it-works"], ["Find a partner", "/partners"], ["Become a partner", start], [signedIn ? "Open app" : "Sign in", signedIn ? "/partners" : "/sign-in"]] },
    { title: "Support", links: [["Help", "/help"], ["Guidelines", "/legal/guidelines"]] },
    { title: "Legal", links: [["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"]] },
  ];
  return (
    <div className="fellowsheap-home min-h-[100dvh] bg-cream text-forest">
      
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-cream focus:p-3">Skip to content</a>
      <header className="pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[76px] items-center justify-between gap-3"}>
          <Link href="/" aria-label="Rent a Fitness Partner home" className="shrink-0 text-[28px] leading-none sm:text-[34px]" style={{ fontFamily: "Sunshiney, cursive" }}>rafp</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <a href="#how-it-works" className="hidden text-body hover:underline sm:inline">How it works</a>
            <Link href={signedIn ? "/partners" : "/sign-in"} onClick={enter} className="inline-flex min-h-[46px] items-center whitespace-nowrap text-body text-forest hover:underline">{signedIn ? "Open app" : "Sign in"}</Link>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <Hero04
          title="Rent a fitness partner."
          description="Work out with an ID-verified partner: strength, cardio, yoga, outdoor, water, combat, dance and sports, in person or on a video call. Partners earn on their own schedule."
          primaryImage={photo}
          secondaryImage="https://images.pexels.com/photos/6551076/pexels-photo-6551076.jpeg?auto=compress&cs=tinysrgb&w=1000"
          primaryAlt="Two people training together in a gym"
          secondaryAlt="Two people working out on rowing machines"
          animation="subtle"
          primaryCTA={{ ctaEnabled: true, text: "Get early access", link: "#launch-signup", variant: "default" }}
        />

        <section id="why" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div className="grid w-full gap-7">
            <div>
              <p className="mb-2 text-headline text-charcoal-60">Why Rent a Fitness Partner?</p>
              <h2 className={heading}>A fitness partner who shows up.</h2>
            </div>
            <div className="space-y-4 text-[16px] leading-[1.65] text-forest">
              <p>Exercise is easier with someone next to you: a pace partner for runs, a buddy for a hike or a swim, someone who expects you at 6 AM. Pick from 64 activities across 11 categories, and filter by experience, intensity, goals and where you like to work out. Every partner passes an ID check.</p>
            </div>
          </div>
        </section>

        <section id="features" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div className="flex flex-col gap-16 md:gap-24">
            {features.map(({ name, description, visual }, i) => (
              <FeatureUIRow key={name} title={name} body={description} visual={visual} reverse={i % 2 === 1} />
            ))}
          </div>
        </section>

        <section id="use-cases" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <ScrollCarousel items={useCases as [string, string][]} header={<div><h2 className={heading}>What you can train together.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">31 workouts and sports across 5 categories. Partners pick as many as they like.</p></div>} />
        </section>

        <section id="how-it-works" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div><p className="text-headline text-charcoal-60">How it works</p><h2 className={heading + " mt-2"}>A simple way to book and get booked.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Students list what they offer. Clients book, pay safely in the app and leave a review when the job is done.</p></div>
          <div className="mt-10 flex flex-col gap-16 md:mt-14 md:gap-24">
            <div className="grid gap-16 md:grid-cols-2 md:gap-10 lg:gap-14">
            {journeys.map(({ name, steps }, i) => (
              <div key={name}>
                <h3 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em]">{name}</h3>
                <VisualPanel className="mt-5">{i === 0 ? <StudentJourneyVisual /> : <ClientJourneyVisual />}</VisualPanel>
                <ol className="mt-6 flex max-w-[460px] flex-col gap-4">{steps.map(([step, description], n) => (
                  <li key={step} className="flex gap-3">
                    <span className="w-7 shrink-0 text-[16px] leading-[1.6] tabular-nums text-charcoal-60">{String(n + 1).padStart(2, "0")}</span>
                    <div><p className="text-headline">{step}</p><p className="text-[16px] leading-[1.6] text-charcoal-60">{description}</p></div>
                  </li>))}</ol>
              </div>
            ))}
            </div>
          </div>
        </section>

        <section id="faqs" className={wrap + " py-12 sm:py-16"}>
          <div className="grid w-full gap-7">
            <h2 className={heading}>Frequently asked questions.</h2>
            <div className="w-full">{faqs.map(([question, answer]) => <details key={question} className="group"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-body font-medium leading-6 [&::-webkit-details-marker]:hidden">{question}<Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-forest transition-transform group-open:rotate-45" /></summary><p className="pb-5 text-[16px] leading-7 text-forest">{answer}</p></details>)}</div>
          </div>
        </section>

      </main>
      <footer className="mt-12 border-t border-line sm:mt-16">
        <div className={wrap + " grid gap-12 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-16"}>
          <div className="max-w-[480px]">
            <Link href="/" aria-label="Rent a Fitness Partner home" className="inline-block text-[34px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>rafp</Link>
            <p className="mt-3 text-[16px] leading-[1.6] text-charcoal-60">Rent a Fitness Partner: work out with ID-verified partners.</p>
            <h2 className="mt-8 text-[20px] font-semibold tracking-[-0.02em]">Get launch updates</h2>
            <p className="mt-1 text-[16px] leading-[1.6] text-charcoal-60">Hear when booking opens. No spam.</p>
            <div className="mt-4">
                        <form id="launch-signup" onSubmit={submit} className="mt-4 w-full scroll-mt-6" aria-busy={state === "loading"}>
              <label htmlFor="launch-email" className="sr-only">Email address</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input id="launch-email" name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} disabled={state === "loading" || state === "success"} onChange={event => { setEmail(event.target.value); if (state === "error") { setState("idle"); setFeedback(""); setInvalid(false); } }} placeholder="you@example.com" aria-invalid={invalid} aria-describedby="launch-feedback" className="min-h-[46px] w-full min-w-0 flex-1 rounded-full border border-line bg-cream px-4 text-body placeholder:text-charcoal/40 disabled:opacity-70" />
                <button type="submit" disabled={state === "loading" || state === "success"} className={button + " shrink-0"}>{state === "loading" ? "Joining…" : state === "success" ? "You're on the list" : "Get launch updates"}</button>
              </div>
              <p id="launch-feedback" role={state === "error" ? "alert" : "status"} aria-live={state === "error" ? "assertive" : "polite"} className={state === "error" ? "mt-3 text-[16px] text-forest" : state === "success" ? "mt-3 text-[16px] font-medium text-forest" : "sr-only"}>{feedback}</p>
            </form>
            </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {footerLinks.map(({ title, links }) => (
              <div key={title}>
                <h2 className="text-charcoal-60 text-headline">{title}</h2>
                <ul className="mt-3 flex flex-col">
                  {links.map(([label, href]) => (
                    <li key={label}><Link href={href} onClick={enter} className="inline-flex min-h-[40px] items-center text-[16px] text-forest hover:underline">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="border-t border-line">
          <div className={wrap + " flex flex-col gap-2 pb-[calc(24px+var(--safe-bottom))] pt-6 text-body text-charcoal-60 sm:flex-row sm:justify-between"}>
            <p>© 2026 Rent a Fitness Partner</p>
            <p>Train together</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
