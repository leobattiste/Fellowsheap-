"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useApp } from "@/lib/store";
import { Hero04 } from "@/components/ui/hero-04";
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
          <div><p className="text-[14px] text-charcoal-60">Use cases</p><h2 className={heading + " mt-2"}>The many ways you can help.</h2><p className="mt-4 max-w-[640px] text-[16px] leading-[1.6] text-charcoal-60">Support can help students meet their everyday needs, overcome financial challenges and continue their education.</p></div>
          <ul className="mt-10 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 md:mt-14">
            {useCases.map(([name, text]) => (
              <li key={name} className="rounded-[20px] border border-line p-5">
                <h3 className="text-[20px] font-semibold leading-[1.25] tracking-[-0.02em]">{name}</h3>
                <p className="mt-2 text-[16px] leading-[1.6] text-charcoal-60">{text}</p>
              </li>
            ))}
          </ul>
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

        <section className={wrap + " py-12 sm:py-16"}>
          <div className="flex w-full flex-col items-start gap-6">
            <div><h2 className="text-[35px] md:text-[45px] font-semibold leading-[1.1] tracking-[-0.04em]">Be among the first students on Fellowsheap.</h2><p className="mt-3 text-[16px] leading-6 text-forest">We&apos;re inviting college students to create and submit their campaigns ahead of our public launch. Sign up for free and share what you need support with.</p></div>
            <Link href={start} onClick={enter} className={button + " shrink-0"}>Start a campaign</Link>
          </div>
          <div className="mt-7">
            <h3 className="text-title3 font-semibold">Get launch updates</h3>
            <p className="mt-2 text-[16px] text-forest">Join the supporter launch list to hear when giving opens.</p>
            <form id="launch-signup" onSubmit={submit} className="mt-4 w-full scroll-mt-6" aria-busy={state === "loading"}>
              <label htmlFor="launch-email" className="mb-2 block text-[18px] font-medium">Email address</label>
              <div className="flex flex-col gap-2 xl:flex-row">
                <input id="launch-email" name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} disabled={state === "loading" || state === "success"} onChange={event => { setEmail(event.target.value); if (state === "error") { setState("idle"); setFeedback(""); setInvalid(false); } }} placeholder="you@example.com" aria-invalid={invalid} aria-describedby="launch-feedback" className="min-h-[46px] w-full min-w-0 rounded-full border border-line bg-cream px-4 text-[18px] placeholder:text-forest disabled:opacity-70" />
                <button type="submit" disabled={state === "loading" || state === "success"} className={button + " shrink-0"}>{state === "loading" ? "Joining…" : state === "success" ? "You're on the list" : "Get launch updates"}</button>
              </div>
              <p id="launch-feedback" role={state === "error" ? "alert" : "status"} aria-live={state === "error" ? "assertive" : "polite"} className={state === "error" ? "mt-3 text-[18px] text-forest" : state === "success" ? "mt-3 text-[18px] font-medium text-forest" : "sr-only"}>{feedback}</p>
            </form>
          </div>
        </section>
      </main>
      <footer className={wrap + " pb-[calc(28px+var(--safe-bottom))] pt-2"}>
        <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div><Link href="/" className="inline-block text-[28px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link><p className="mt-2 text-[16px] text-forest">© 2026 Fellowsheap.</p></div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-4 text-[18px] text-forest">{[["Help","/help"],["Start a campaign",start],[signedIn ? "Open app" : "Sign in",signedIn ? "/explore" : "/sign-in"],["Guidelines","/legal/guidelines"],["Terms","/legal/terms"],["Privacy","/legal/privacy"]].map(([label, href]) => <Link key={label} href={href} onClick={enter} className="hover:underline">{label}</Link>)}</nav>
        </div>
      </footer>
    </div>
  );
}
