"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Hero04 } from "@/components/ui/hero-04";
import { ScrollCarousel } from "@/components/ui/scroll-carousel";
import { FeatureUIRow, CampaignVisual, MessagesVisual, ProfileVisual, VisualPanel, StudentJourneyVisual, DonorJourneyVisual } from "@/components/ui/feature-ui-row";
import { Plus, ChevronRight } from "@/components/hi";

const photo = "https://images.pexels.com/photos/32213304/pexels-photo-32213304/free-photo-of-diverse-group-of-students-holding-books-on-campus.jpeg?auto=compress&cs=tinysrgb&w=1600";
const wrap = "mx-auto w-full max-w-[1200px] lg:max-w-none px-5 sm:px-8 lg:px-12";
const button = "pressable inline-flex min-h-[46px] items-center justify-center rounded-full border border-forest bg-forest px-6 py-2.5 text-[18px] font-normal text-cream disabled:opacity-60";
const heading = "text-[35px] md:text-[45px] font-semibold leading-[1.1] tracking-[-0.04em]";
const linkStyle = "underline decoration-forest underline-offset-4 hover:decoration-forest";
const features = [
  { name: "Campaigns", visual: <CampaignVisual />, description: "Discover campaigns from college students, learn about their stories, contribute toward their everyday needs, save campaigns for later and stay informed through fundraising updates." },
  { name: "Messages", visual: <MessagesVisual />, description: "Connect privately with students, offer words of encouragement, share advice and provide meaningful support beyond financial contributions." },
  { name: "Profiles", visual: <ProfileVisual />, description: "Explore student profiles, learn about their educational journeys, follow their progress and stay connected with the people you support." },
];
const useCases = [
  ["Food and groceries", "Help students afford everyday meals and groceries while attending college."],
  ["Housing and utilities", "Help students cover rent, electricity and other essential living expenses."],
  ["Books and school supplies", "Support the purchase of textbooks, course materials and classroom essentials."],
  ["Transportation", "Help students afford gas, public transportation and commuting expenses."],
  ["Technology", "Help students access laptops, software and equipment needed for their education."],
  ["Health and personal care", "Support students with healthcare expenses, hygiene products and personal necessities."],
  ["Tuition and fees", "Help students cover outstanding educational expenses and enrollment costs."],
  ["Mentorship and encouragement", "Share advice, professional guidance and words of encouragement with students."],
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
  ["Can I donate anonymously?", "Yes. When giving opens, you can choose to keep your identity private from the public."],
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

  const footerLinks: { title: string; links: [string, string][] }[] = [
    { title: "Fellowsheap", links: [["How it works", "/#how-it-works"], ["Explore campaigns", "/explore"], ["Start a campaign", start], [signedIn ? "Open app" : "Sign in", signedIn ? "/explore" : "/sign-in"]] },
    { title: "Support", links: [["Help", "/help"], ["Guidelines", "/legal/guidelines"]] },
    { title: "Legal", links: [["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"]] },
  ];
  return (
    <div className="fellowsheap-home min-h-[100dvh] bg-cream text-forest">
      
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-cream focus:p-3">Skip to content</a>
      <header className="pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[76px] items-center justify-between gap-3"}>
          <Link href="/" aria-label="Fellowsheap home" className="shrink-0 text-[28px] leading-none sm:text-[34px]" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <a href="#how-it-works" className="hidden text-[18px] hover:underline sm:inline">How it works</a>
            <Link href={signedIn ? "/explore" : "/sign-in"} onClick={enter} className="inline-flex min-h-[46px] items-center whitespace-nowrap text-[18px] text-forest hover:underline">{signedIn ? "Open app" : "Sign in"}</Link>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <Hero04
          title="Help a student keep going."
          description="Help cover groceries, rent and books, so college students have more room to focus on their education."
          primaryImage={photo}
          secondaryImage="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=85"
          primaryAlt="College students holding books together on campus"
          secondaryAlt="Students gathered around a table"
          animation="subtle"
          primaryCTA={{ ctaEnabled: true, text: "Get early access", link: "#launch-signup", variant: "default" }}
        />

        <section id="why" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div className="grid w-full gap-7">
            <div>
              <p className="mb-2 text-[12px] font-normal leading-4 text-charcoal-60">Why Fellowsheap?</p>
              <h2 className={heading}>Everyday expenses shouldn&apos;t stand in the way of education.</h2>
            </div>
            <div className="space-y-4 text-[16px] leading-[1.65] text-forest">
              <p>From groceries and housing to books and transportation, everyday expenses can make pursuing an education difficult. Fellowsheap gives students a place to seek support, easing financial pressures so they can focus on their studies.</p>
            </div>
          </div>
        </section>

        <section id="features" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div><p className="text-[14px] text-charcoal-60">Features</p><h2 className={heading + " mt-2"}>A better way to connect with and support students.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Tools for supporting students, building connections and following their educational journeys.</p></div>
          <div className="mt-10 flex flex-col gap-16 md:mt-14 md:gap-24">
            {features.map(({ name, description, visual }, i) => (
              <FeatureUIRow key={name} title={name} body={description} visual={visual} reverse={i % 2 === 1} />
            ))}
          </div>
        </section>

        <section id="use-cases" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <ScrollCarousel items={useCases as [string, string][]} header={<div><p className="text-[14px] text-charcoal-60">Use cases</p><h2 className={heading + " mt-2"}>The many ways you can help.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Support can help students meet their everyday needs, overcome financial challenges and continue their education.</p></div>} />
        </section>

        <section id="how-it-works" className={wrap + " scroll-mt-6 py-12 sm:py-16 lg:py-20"}>
          <div><p className="text-[14px] text-charcoal-60">How it works</p><h2 className={heading + " mt-2"}>A simpler way to give and receive support.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Fellowsheap connects students seeking financial assistance with people who want to support their education.</p></div>
          <div className="mt-10 flex flex-col gap-16 md:mt-14 md:gap-24">
            <div className="grid gap-16 md:grid-cols-2 md:gap-10 lg:gap-14">
            {journeys.map(({ name, steps }, i) => (
              <div key={name}>
                <h3 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em]">{name}</h3>
                <VisualPanel className="mt-5">{i === 0 ? <StudentJourneyVisual /> : <DonorJourneyVisual />}</VisualPanel>
                <ol className="mt-6 flex max-w-[460px] flex-col gap-4">{steps.map(([step, description], n) => (
                  <li key={step} className="flex gap-3">
                    <span className="w-5 shrink-0 text-[16px] leading-[1.6] tabular-nums text-charcoal-60">{n + 1}</span>
                    <div><p className="text-[16px] font-semibold leading-[1.6]">{step}</p><p className="text-[16px] leading-[1.6] text-charcoal-60">{description}</p></div>
                  </li>))}</ol>
              </div>
            ))}
            </div>
          </div>
        </section>

        <section id="faqs" className={wrap + " py-12 sm:py-16"}>
          <div className="grid w-full gap-7">
            <h2 className={heading}>Frequently asked questions.</h2>
            <div className="w-full">{faqs.map(([question, answer]) => <details key={question} className="group"><summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[18px] font-medium leading-6 [&::-webkit-details-marker]:hidden">{question}<Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-forest transition-transform group-open:rotate-45" /></summary><p className="pb-5 text-[16px] leading-7 text-forest">{answer}</p></details>)}</div>
          </div>
        </section>

      </main>
      <footer className="mt-12 border-t border-line sm:mt-16">
        <div className={wrap + " grid gap-12 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-16"}>
          <div className="max-w-[480px]">
            <Link href="/" className="inline-block text-[34px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link>
            <p className="mt-3 text-[16px] leading-[1.6] text-charcoal-60">Fundraising for college students&apos; everyday needs.</p>
            <h2 className="mt-8 text-[20px] font-semibold tracking-[-0.02em]">Get launch updates</h2>
            <p className="mt-1 text-[16px] leading-[1.6] text-charcoal-60">Hear when giving opens. No spam.</p>
            <div className="mt-4">
                        <form id="launch-signup" onSubmit={submit} className="mt-4 w-full scroll-mt-6" aria-busy={state === "loading"}>
              <label htmlFor="launch-email" className="sr-only">Email address</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input id="launch-email" name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} disabled={state === "loading" || state === "success"} onChange={event => { setEmail(event.target.value); if (state === "error") { setState("idle"); setFeedback(""); setInvalid(false); } }} placeholder="you@example.com" aria-invalid={invalid} aria-describedby="launch-feedback" className="min-h-[46px] w-full min-w-0 flex-1 rounded-full border border-line bg-cream px-4 text-[18px] placeholder:text-charcoal/40 disabled:opacity-70" />
                <button type="submit" disabled={state === "loading" || state === "success"} className={button + " shrink-0"}>{state === "loading" ? "Joining…" : state === "success" ? "You're on the list" : "Get launch updates"}</button>
              </div>
              <p id="launch-feedback" role={state === "error" ? "alert" : "status"} aria-live={state === "error" ? "assertive" : "polite"} className={state === "error" ? "mt-3 text-[16px] text-forest" : state === "success" ? "mt-3 text-[16px] font-medium text-forest" : "sr-only"}>{feedback}</p>
            </form>
            </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {footerLinks.map(({ title, links }) => (
              <div key={title}>
                <h2 className="text-[14px] text-charcoal-60">{title}</h2>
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
          <div className={wrap + " flex flex-col gap-2 pb-[calc(24px+var(--safe-bottom))] pt-6 text-[14px] text-charcoal-60 sm:flex-row sm:justify-between"}>
            <p>© 2026 Fellowsheap</p>
            <p>Made for college students</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
