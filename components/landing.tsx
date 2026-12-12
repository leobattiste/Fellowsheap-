"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Hero04 } from "@/components/ui/hero-04";
import { ScrollCarousel } from "@/components/ui/scroll-carousel";
import { FeatureUIRow, ServicesVisual, MessagesVisual, ProfileVisual, VisualPanel, StudentJourneyVisual, ClientJourneyVisual } from "@/components/ui/feature-ui-row";
import { Plus, ChevronRight } from "@/components/hi";
import { CATEGORIES } from "@/lib/services";

const photo = "https://images.pexels.com/photos/32213304/pexels-photo-32213304/free-photo-of-diverse-group-of-students-holding-books-on-campus.jpeg?auto=compress&cs=tinysrgb&w=1600";
const wrap = "mx-auto w-full max-w-[1200px] lg:max-w-none px-5 sm:px-8 lg:px-12";
const button = "pressable inline-flex min-h-[46px] items-center justify-center rounded-full border border-forest bg-forest px-6 py-2.5 text-body font-normal text-cream disabled:opacity-60";
const heading = "text-[35px] md:text-[45px] font-semibold leading-[1.1] tracking-[-0.04em]";
const linkStyle = "underline decoration-forest underline-offset-4 hover:decoration-forest";
const features = [
  { name: "Services", visual: <ServicesVisual />, description: "Browse services from verified college students, from moving help and pet care to tutoring, design and companionship. Compare prices, availability and reviews before you book." },
  { name: "Messages", visual: <MessagesVisual />, description: "Talk with a student before and after you book: share details, agree on times and keep everything about the job in one place." },
  { name: "Profiles", visual: <ProfileVisual />, description: "See who you're hiring: their school, major, skills, languages, reviews and the services they offer." },
];
const useCases = CATEGORIES.map((c) => [c.name, c.subs.slice(0, 4).join(", ") + (c.subs.length > 4 ? " and more." : ".")]);
const journeys = [
  { name: "For students", steps: [
    ["Create your profile", "Sign up for free and verify your school email address."],
    ["List your services", "Choose what you offer, set your price and when you're available."],
    ["Get booked and paid", "Accept requests, do the job and get paid to your bank."],
  ] },
  { name: "For clients", steps: [
    ["Find a student", "Browse by category, location, price, availability and reviews."],
    ["Book and pay", "Send a request. You pay when the student accepts, and the money is held until the job is done."],
    ["Review", "Mark the job complete and leave a review to help others."],
  ] },
];
const faqs = [
  ["What is Rent a College Student?", "A marketplace where you can hire verified college students for everyday help, skills and companionship, and where students earn money on their own schedule."],
  ["Who can offer services?", "College students aged 18 or older who verify a school email address. Students can offer services in more than one category."],
  ["What can I hire a student for?", "20 categories: automotive, beauty and wellness, business and admin, companionship, design, education, errands, events, fashion, home, marketing, moving, music, pet care, photography and video, sports and fitness, tech, web development, writing and translation, and yard work. Students can add their own subcategory, which we review first."],
  ["Is companionship really platonic?", "Yes. Companionship is strictly non-sexual and meets in public places or online. Anything else breaks our rules and gets the account removed."],
  ["What isn't allowed?", "Anything illegal or sexual, regulated or dangerous work, and academic dishonesty such as doing someone's graded assignments or exams."],
  ["How does payment work?", "You pay through Stripe when the student accepts your request. The money is held until you mark the job complete, then paid to the student in full. No booking fees."],
  ["Can I cancel?", "Yes, before the job starts. If you've already paid, the payment is refunded."],
  ["When does it launch?", "We haven't announced a launch date. Join the launch list and we'll email you when booking opens."],
];

export function Landing() {
  const { signedIn, finishOnboarding } = useApp();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [invalid, setInvalid] = useState(false);
  const start = signedIn ? "/dashboard?tab=services" : "/sign-in?mode=up";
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
    { title: "Rent a College Student", links: [["How it works", "/#how-it-works"], ["Find students", "/students"], ["Offer a service", start], [signedIn ? "Open app" : "Sign in", signedIn ? "/students" : "/sign-in"]] },
    { title: "Support", links: [["Help", "/help"], ["Guidelines", "/legal/guidelines"]] },
    { title: "Legal", links: [["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"]] },
  ];
  return (
    <div className="fellowsheap-home min-h-[100dvh] bg-cream text-forest">
      
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-cream focus:p-3">Skip to content</a>
      <header className="pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[76px] items-center justify-between gap-3"}>
          <Link href="/" aria-label="Rent a College Student home" className="shrink-0 text-[28px] leading-none sm:text-[34px]" style={{ fontFamily: "Sunshiney, cursive" }}>racs</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <a href="#how-it-works" className="hidden text-body hover:underline sm:inline">How it works</a>
            <Link href={signedIn ? "/students" : "/sign-in"} onClick={enter} className="inline-flex min-h-[46px] items-center whitespace-nowrap text-body text-forest hover:underline">{signedIn ? "Open app" : "Sign in"}</Link>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <Hero04
          title="Rent a college student."
          description="Hire verified college students for errands, moving, tutoring, design, pet care, companionship and more, and help them earn on their own schedule."
          primaryImage={photo}
          secondaryImage="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=85"
          primaryAlt="College students together on campus"
          secondaryAlt="Students gathered around a table"
          animation="subtle"
          primaryCTA={{ ctaEnabled: true, text: "Get early access", link: "#launch-signup", variant: "default" }}
        />

        <section id="why" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div className="grid w-full gap-7">
            <div>
              <p className="mb-2 text-headline text-charcoal-60">Why Rent a College Student?</p>
              <h2 className={heading}>Real help from students who need the work.</h2>
            </div>
            <div className="space-y-4 text-[16px] leading-[1.65] text-forest">
              <p>College students have skills, energy and flexible hours, and most need to earn money around their classes. Rent a College Student lets you hire them for the things you need done, and every booking helps a student pay for school and everyday life.</p>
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
          <ScrollCarousel items={useCases as [string, string][]} header={<div><h2 className={heading}>What you can hire a student for.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Fourteen categories, from everyday help to professional skills. Students can offer services in as many as they like.</p></div>} />
        </section>

        <section id="how-it-works" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div><p className="text-headline text-charcoal-60">How it works</p><h2 className={heading + " mt-2"}>A simple way to hire and get hired.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Students list what they offer. Clients book, pay safely in the app and leave a review when the job is done.</p></div>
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
            <Link href="/" aria-label="Rent a College Student home" className="inline-block text-[34px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>racs</Link>
            <p className="mt-3 text-[16px] leading-[1.6] text-charcoal-60">Rent a College Student: hire verified college students for everyday help and skills.</p>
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
            <p>© 2026 Rent a College Student</p>
            <p>Made for college students</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
