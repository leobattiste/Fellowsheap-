"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { BadgeCheck, BookOpen, Check, ChevronRight, Compass, Heart, Menu, MessageCircle, Plus, School, UserCircle, X } from "@/components/hi";

const links = [["Why Fellowsheap", "#why"], ["Features", "#features"], ["How it works", "#how-it-works"], ["FAQs", "#faqs"]];
const primary = "pressable inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-forest bg-forest px-6 py-3 text-body font-normal text-cream";
const secondary = "pressable inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-line bg-cream px-6 py-3 text-body font-normal text-forest";
const wrap = "mx-auto w-full max-w-[1240px] px-4 sm:px-8 lg:px-10";
const section = "scroll-mt-24 py-16 md:py-24";
const title = "text-[36px] font-semibold leading-[1.06] tracking-[-0.045em] sm:text-[48px] lg:text-[60px]";
const copy = "text-[17px] leading-[1.55] text-charcoal-60 md:text-[19px]";
const heroPhoto = "https://images.pexels.com/photos/32213304/pexels-photo-32213304/free-photo-of-diverse-group-of-students-holding-books-on-campus.jpeg?auto=compress&cs=tinysrgb&w=1600";
const studyPhoto = "https://images.unsplash.com/photo-1741699428220-65f37f3fbbcb?auto=format&fit=crop&w=1200&q=80";

const journeys = [
  { label: "For students", items: [
    ["Create an account", "Sign up for free and verify your school email."],
    ["Create a campaign", "Share your story, describe your needs and set a fundraising goal."],
    ["Submit for review", "Send your campaign for review and complete your payout setup."],
    ["Receive support", "Once your campaign is published, share it, receive donations and keep supporters updated."],
  ] },
  { label: "For donors", items: [
    ["Explore campaigns", "Discover college students raising money for everyday necessities after launch."],
    ["Choose a campaign", "Read their stories and learn what they need help with."],
    ["Make a donation", "Contribute an amount of your choice, publicly or anonymously."],
    ["Stay connected", "Follow students, receive updates and offer encouragement."],
  ] },
];
const faqs = [
  ["What is Fellowsheap?", "Fellowsheap is a fundraising and community support platform dedicated to helping college students afford everyday necessities."],
  ["Who can start a campaign?", "College students aged 18 or older who meet our verification requirements can create campaigns for their own essential needs."],
  ["What can students raise money for?", "Food, housing, utilities, transportation, tuition and fees, school supplies, technology, healthcare, personal care, clothing, childcare and other essential needs."],
  ["How are students verified?", "Students confirm access to their school email address ending in .edu. Campaigns are reviewed before publication."],
  ["Does Fellowsheap charge any fees?", "Creating an account and starting a campaign are free. Fellowsheap does not charge students a platform fee. Payment processing fees apply when donations open; donors may leave an optional tip."],
  ["How will students receive donations?", "The planned payment flow uses Stripe connected accounts. Students must complete identity, bank and payout requirements before receiving funds."],
  ["Can I donate anonymously?", "Yes. When donations open, donors can choose to keep their identity private from the public."],
  ["Can I support students without donating?", "Yes. When the platform launches, you can share campaigns, follow students and send encouragement through private messages. Students control their message requests."],
  ["Are donations tax-deductible?", "No. Contributions are personal gifts to students rather than tax-deductible charitable contributions."],
  ["When will Fellowsheap launch?", "We're inviting our first college students to create and submit campaigns before public fundraising opens. A public launch date has not been announced."],
];

function Preview({ kind }: { kind: "campaigns" | "messages" | "profiles" }) {
  return (
    <div aria-hidden="true" className="w-full min-w-0 rounded-card border border-line bg-cream p-4 text-forest">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <span className="text-[20px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</span>
        <Menu className="h-5 w-5" />
      </div>
      {kind === "campaigns" ? <>
        <div className="mt-4 flex items-center justify-between"><span className="text-title2 font-semibold">Donate</span><Compass className="h-5 w-5" /></div>
        <div className="mt-3 flex items-center gap-3 rounded-card border border-line p-3">
          <div className="grid aspect-square w-[84px] shrink-0 place-items-center rounded-[14px] bg-sage-100"><BookOpen className="h-9 w-9" /></div>
          <div className="min-w-0"><p className="text-caption text-charcoal-60">School supplies</p><p className="text-callout font-semibold">Books for next semester</p><p className="mt-1 text-footnote"><span className="font-semibold text-money">$0</span> of $250</p></div>
        </div>
        <div className="mt-3 flex items-center gap-2"><div className="grid h-[38px] flex-1 place-items-center rounded-full bg-forest text-footnote text-cream">Donate</div><div className="grid h-[38px] w-[38px] place-items-center rounded-full border border-line"><Heart className="h-5 w-5" /></div></div>
      </> : kind === "messages" ? <>
        <div className="mt-4 flex items-center gap-2"><UserCircle className="h-8 w-8" /><div><p className="text-callout font-semibold">Messages</p><p className="text-caption text-charcoal-60">Private conversation</p></div></div>
        <div className="mt-4 space-y-3 text-subhead">
          <p className="ml-6 rounded-card border border-line p-3">Wishing you a great semester. Keep going!</p>
          <p className="mr-6 rounded-card bg-sage-100 p-3">Thank you for the encouragement.</p>
        </div>
        <div className="mt-4 rounded-full border border-line px-4 py-2.5 text-footnote text-charcoal-60">Write a message</div>
      </> : <>
        <div className="mt-4 flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-full bg-sage-100"><UserCircle className="h-9 w-9" /></div><div><p className="flex items-center gap-1 text-callout font-semibold">Student profile <BadgeCheck className="h-4 w-4" /></p><p className="text-caption text-charcoal-60">School email verified</p></div></div>
        <p className="mt-3 text-subhead text-charcoal-60">Learning, growing and working toward graduation.</p>
        <div className="mt-4 flex gap-2"><div className="grid h-[38px] flex-1 place-items-center rounded-full bg-forest text-footnote text-cream">Follow</div><div className="grid h-[38px] flex-1 place-items-center rounded-full border border-line text-footnote">Message</div></div>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-subhead"><span>Campaigns</span><ChevronRight className="h-5 w-5" /></div>
      </>}
    </div>
  );
}

export function Landing() {
  const { signedIn, finishOnboarding } = useApp();
  const [menu, setMenu] = useState(false);
  const start = signedIn ? "/fundraise" : "/sign-in?mode=up";
  const cta = (className = primary) => <Link href={start} onClick={() => { finishOnboarding(); setMenu(false); }} className={className}>Start a campaign <ChevronRight className="h-5 w-5 shrink-0" /></Link>;
  const enter = () => { finishOnboarding(); setMenu(false); };

  return (
    <div className="min-h-[100dvh] bg-cream text-forest">
      <header className="sticky top-0 z-40 border-b border-line bg-cream pt-[var(--safe-top)]">
        <div className={wrap + " flex min-h-[72px] items-center justify-between gap-4"}>
          <Link href="/" aria-label="Fellowsheap home" className="shrink-0 text-[30px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</Link>
          <nav aria-label="Landing page" className="hidden items-center gap-6 lg:flex">{links.map(([label, href]) => <a key={href} href={href} className="text-subhead hover:underline hover:underline-offset-4">{label}</a>)}</nav>
          <div className="hidden items-center gap-4 sm:flex"><Link href={signedIn ? "/explore" : "/sign-in"} onClick={enter} className="text-body">{signedIn ? "Open app" : "Sign in"}</Link>{cta()}</div>
          <button type="button" onClick={() => setMenu(!menu)} aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="landing-menu" className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line lg:hidden">{menu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}</button>
        </div>
        {menu && <nav id="landing-menu" aria-label="Mobile landing page" className={wrap + " border-t border-line pb-5 pt-3 lg:hidden"}>{links.map(([label, href]) => <a key={href} href={href} onClick={() => setMenu(false)} className="block py-3 text-body">{label}</a>)}<div className="mt-2 flex flex-wrap gap-2"><Link href={signedIn ? "/explore" : "/sign-in"} onClick={enter} className={secondary}>{signedIn ? "Open app" : "Sign in"}</Link>{cta()}</div></nav>}
      </header>
      <main>
        <section className={wrap + " pb-8 pt-16 text-center md:pt-24"}>
          <p className="text-subhead text-charcoal-60">Now welcoming our first student fundraisers</p>
          <h1 className="mx-auto mt-5 max-w-[1000px] text-[clamp(46px,7.4vw,96px)] font-semibold leading-[0.99] tracking-[-0.055em]">Help college students afford the essentials.</h1>
          <p className={copy + " mx-auto mt-6 max-w-[670px]"}>Fellowsheap connects college students with people who want to support them through financial contributions, encouragement and meaningful connections.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">{cta()}<a href="#why" className={secondary}>Learn more</a></div>
          <p className="mt-3 text-footnote text-charcoal-60">Free to join. Create your campaign before public launch.</p>
          <div className="relative mt-10 overflow-hidden rounded-card border border-line bg-sage-100 md:mt-14">
            {/* Stock photography shows campus life, not Fellowsheap users or beneficiaries. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroPhoto} alt="A group of students with books sitting together on campus" width={1600} height={1067} fetchPriority="high" className="h-[260px] w-full object-cover object-center sm:h-[380px] md:h-[500px]" />
            <div className="relative mx-auto -mt-10 grid max-w-[900px] grid-cols-1 items-end gap-3 px-5 pb-5 sm:grid-cols-3 md:-mt-24 md:px-8 md:pb-8">
              <div className="hidden sm:block"><Preview kind="messages" /></div>
              <Preview kind="campaigns" />
              <div className="hidden sm:block"><Preview kind="profiles" /></div>
            </div>
            <p className="pb-3 text-caption text-charcoal-60">Illustrative product previews. Stock photography.</p>
          </div>
        </section>
        <section id="why" className={section + " " + wrap}>
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div><h2 className={title}>Everyday expenses shouldn&apos;t stand in the way of education.</h2><p className={copy + " mt-6"}>College comes with expenses far beyond tuition. Groceries, housing, transportation and school supplies can become difficult to afford while pursuing a degree.</p><p className={copy + " mt-4"}>Fellowsheap gives students a dedicated place to ask for support and connect with people who want to see them succeed, so they can stay focused on their education.</p></div>
            <figure className="overflow-hidden rounded-card border border-line bg-sage-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={studyPhoto} alt="A student studying with books at a university library" width={1200} height={900} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            </figure>
          </div>
        </section>
        <section id="features" className={section + " border-y border-line"}>
          <div className={wrap}>
            <h2 className={title + " max-w-[760px]"}>Different ways to support students.</h2>
            <p className={copy + " mt-4 max-w-[660px]"}>Discover the people behind each campaign and support them throughout their educational journey.</p>
            <div className="mt-9 grid gap-3 md:grid-cols-2">
              <article className="grid overflow-hidden rounded-card border border-line md:col-span-2 md:grid-cols-2">
                <div className="flex flex-col justify-center p-6 md:p-10"><Compass className="mb-5 h-7 w-7" /><h3 className="text-[30px] font-semibold tracking-tight">Campaigns</h3><p className={copy + " mt-3"}>Discover campaigns from college students, learn about their stories, contribute toward everyday needs, save campaigns for later and stay informed through fundraising updates.</p></div>
                <div className="flex items-center justify-center border-t border-line bg-sage-100 p-6 md:border-l md:border-t-0 md:p-10"><div className="w-full max-w-[350px]"><Preview kind="campaigns" /></div></div>
              </article>
              {[{ kind: "messages" as const, Icon: MessageCircle, name: "Messages", text: "Connect privately with students, offer words of encouragement, share advice and provide meaningful support beyond financial contributions." }, { kind: "profiles" as const, Icon: UserCircle, name: "Profiles", text: "Explore student profiles, learn about their educational journeys, follow their progress and stay connected with the people you support." }].map(({kind, Icon, name, text}) => <article key={kind} className="flex flex-col overflow-hidden rounded-card border border-line"><div className="flex-1 p-6 md:p-9"><Icon className="mb-5 h-7 w-7" /><h3 className="text-[30px] font-semibold tracking-tight">{name}</h3><p className={copy + " mt-3"}>{text}</p></div><div className="flex justify-center border-t border-line bg-sage-100 p-6 md:p-9"><div className="w-full max-w-[350px]"><Preview kind={kind} /></div></div></article>)}
            </div>
            <p className="mt-3 text-footnote text-charcoal-60">Product previews are examples of the intended experience at launch.</p>
          </div>
        </section>
        <section id="how-it-works" className={section + " " + wrap}>
          <h2 className={title}>Giving and receiving support made simple.</h2>
          <div className="mt-9 grid gap-3 md:grid-cols-2">
            {journeys.map(({label, items}, j) => <article key={label} className="rounded-card border border-line p-6 md:p-9"><div className="flex items-center gap-3">{j === 0 ? <School className="h-7 w-7" /> : <Heart className="h-7 w-7" />}<h3 className="text-title1 font-semibold">{label}</h3></div><ol className="mt-6 divide-y divide-line">{items.map(([name, text], i) => <li key={name} className="flex gap-4 py-5 first:pt-0"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-subhead tabular-nums">0{i+1}</span><div><h4 className="text-title3 font-semibold">{name}</h4><p className="mt-1 text-body leading-relaxed text-charcoal-60">{text}</p></div></li>)}</ol>{j === 0 ? cta(primary + " w-full") : <p className="text-footnote text-charcoal-60">Donations will be available after public launch.</p>}</article>)}
          </div>
        </section>
        <section id="faqs" className={section + " border-t border-line"}>
          <div className={wrap + " grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16"}>
            <div><h2 className={title}>Frequently asked questions.</h2><p className={copy + " mt-4"}>Everything you need to know before getting started.</p><Link href="/help" onClick={enter} className="mt-5 inline-flex items-center gap-1 text-body underline underline-offset-4">Visit help <ChevronRight className="h-5 w-5" /></Link></div>
            <div className="border-t border-line">{faqs.map(([q,a]) => <details key={q} className="group border-b border-line"><summary className="flex min-h-[62px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-body font-medium [&::-webkit-details-marker]:hidden">{q}<Plus className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" /></summary><p className="pb-5 pr-8 text-body leading-relaxed text-charcoal-60">{a}</p></details>)}</div>
          </div>
        </section>
        <section className={wrap + " pb-16 md:pb-24"}>
          <div className="rounded-card bg-forest px-6 py-16 text-center text-cream md:px-14 md:py-24">
            <h2 className={title + " mx-auto max-w-[800px]"}>Be among the first students on Fellowsheap.</h2>
            <p className="mx-auto mt-5 max-w-[650px] text-[18px] leading-relaxed text-cream/80">We&apos;re inviting a small group of college students to create their fundraising campaigns ahead of our public launch. If you need help covering everyday expenses, sign up, share your story and tell us what you need support with.</p>
            <div className="mt-7">{cta("pressable inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-cream bg-cream px-6 py-3 text-body font-normal text-forest")}</div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-footnote text-cream/80"><Check className="h-4 w-4" /> Free to join. No platform fees for students.</p>
          </div>
        </section>
      </main>
      <footer className="border-t border-line pb-[calc(24px+var(--safe-bottom))] pt-10">
        <div className={wrap}>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-[2fr_1fr_1fr_1fr]">
            <div className="col-span-2 md:col-span-1"><Link href="/" className="text-[30px] leading-none" style={{fontFamily:"Sunshiney, cursive"}}>Fellowsheap</Link><p className="mt-3 max-w-[260px] text-subhead text-charcoal-60">Helping college students afford the essentials and stay focused on their education.</p></div>
            {[{name:"Platform",items:[["Donate","/explore"],["Fundraise","/fundraise"],["Sign in","/sign-in"],["Sign up","/sign-in?mode=up"]]},{name:"Information",items:[["About","/legal/about"],["Partnerships","/legal/partnership"],["Help","/help"]]},{name:"Legal",items:[["Community guidelines","/legal/guidelines"],["Terms of service","/legal/terms"],["Privacy policy","/legal/privacy"]]}].map(group => <div key={group.name}><h3 className="text-body font-semibold">{group.name}</h3><div className="mt-3 flex flex-col gap-3">{group.items.map(([label,href]) => <Link key={href} href={href} onClick={enter} className="text-subhead text-charcoal-60 hover:underline">{label}</Link>)}</div></div>)}
          </div>
          <div aria-hidden="true" className="mt-12 overflow-hidden text-center text-[clamp(55px,15vw,190px)] leading-none tracking-tight" style={{fontFamily:"Sunshiney, cursive"}}>Fellowsheap</div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-footnote text-charcoal-60"><span>© 2026 Fellowsheap.</span><span>Photography: <a className="underline underline-offset-2" href="https://www.pexels.com/photo/diverse-group-of-students-holding-books-on-campus-32213304/">Yusuf Çelik / Pexels</a> · <a className="underline underline-offset-2" href="https://unsplash.com/photos/student-studies-at-a-library-with-books-klbApl9mxr0">Zoshua Colah / Unsplash</a></span></div>
        </div>
      </footer>
    </div>
  );
}
