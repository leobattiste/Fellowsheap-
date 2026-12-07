"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, SlidersHorizontal, ChevronDown } from "@/components/hi";
import { Button } from "@/components/ui";

type Topic = "Getting started" | "Fundraising" | "Donating" | "Messages" | "Safety" | "Account";
const TOPICS: Topic[] = ["Getting started", "Fundraising", "Donating", "Messages", "Safety", "Account"];

const FAQS: { topic: Topic; q: string; a: string }[] = [
  { topic: "Getting started", q: "What is Fellowsheap?", a: "A platform connecting college students in need with people who want to support them. Students raise money for everyday essentials, and supporters can give, connect and offer encouragement." },
  { topic: "Getting started", q: "Do I need an account?", a: "You can browse campaigns without one. You need an account to bookmark campaigns, message people, fundraise or donate with your name shown." },
  { topic: "Getting started", q: "Is there a separate account for students and supporters?", a: "No. Everyone signs up the same way. Students verify their enrollment only when they want to start a campaign." },
  { topic: "Fundraising", q: "Who can start a campaign?", a: "Any college student who verifies their enrollment with a school email address ending in .edu. We send a 6-digit code to that address." },
  { topic: "Fundraising", q: "What can I raise money for?", a: "Everyday essentials: food and groceries, housing, utilities, transportation, tuition and fees, books and school supplies, technology, health and wellness, personal care, clothing, childcare and emergencies." },
  { topic: "Fundraising", q: "How are campaigns reviewed?", a: "Every campaign is reviewed by our team before it goes live, usually within a day. If something needs changing, you'll see a note on your campaign." },
  { topic: "Fundraising", q: "Who sees my supporting documents?", a: "Only you and the Fellowsheap review team. Documents like a rent notice or bill are never shown on your campaign." },
  { topic: "Fundraising", q: "How do I receive the money?", a: "Set up payouts on the Fundraise page. Donations go to your own Stripe account and then to your bank." },
  { topic: "Fundraising", q: "Are there fees?", a: "Fellowsheap charges students no platform fee. Stripe deducts card processing fees from each donation." },
  { topic: "Fundraising", q: "Could donations affect my financial aid?", a: "It depends on your school. Ask your financial aid office whether gifts need to be reported." },
  { topic: "Donating", q: "Where does my donation go?", a: "Straight to the student's own Stripe account, then to their bank. Tips to Fellowsheap are optional and keep the platform free for students." },
  { topic: "Donating", q: "Are donations tax-deductible?", a: "No. Donations are personal gifts to students, not to a charity." },
  { topic: "Donating", q: "Can I donate anonymously?", a: "Yes. Turn on Donate anonymously and your name won't be shown on the campaign." },
  { topic: "Donating", q: "Can I get a refund?", a: "Contact us if you believe a campaign was misleading. Refunds are handled case by case." },
  { topic: "Messages", q: "Do I need to donate to send a message?", a: "No. Anyone can message a student, and donating never requires a student to reply." },
  { topic: "Messages", q: "What are message requests?", a: "First messages from someone new arrive as requests. You can accept, decline or block, and you never have to reply." },
  { topic: "Messages", q: "Can I stop new message requests?", a: "Yes. In Edit profile, turn off Allow message requests." },
  { topic: "Safety", q: "How do I report something?", a: "Use the three-dots menu on any campaign, profile or conversation and choose Report. Our team reviews every report." },
  { topic: "Safety", q: "Someone asked me to pay outside Fellowsheap", a: "Don't. Payments outside Fellowsheap aren't protected. Report the message and we'll look into it." },
  { topic: "Safety", q: "How do I block someone?", a: "Open the three-dots menu on their profile, campaign or conversation and choose Block. They won't be able to message you." },
  { topic: "Account", q: "How do I change my username or photo?", a: "Go to Settings, then Edit profile." },
  { topic: "Account", q: "I forgot my password", a: "On the sign-in page, enter your email and tap Forgot password. We'll send you a reset link." },
];

export default function Help() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<Topic | "All">("All");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const searching = Boolean(q.trim()) || topic !== "All";

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return FAQS.filter((f) => (topic === "All" || f.topic === topic) && (!n || `${f.q} ${f.a}`.toLowerCase().includes(n)));
  }, [q, topic]);

  return (
    <div className="pb-8">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">FAQs</h1></div>

      <div className="flex gap-2 px-4 pt-3">
        <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line px-4">
          <Search className="h-6 w-6 shrink-0 text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help"
            className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-charcoal-60" aria-label="Search help" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}><X className="h-6 w-6 text-charcoal-60" /></button>}
        </label>
        <button onClick={() => setOpen((o) => !o)} aria-label="Filter topics" aria-expanded={open}
          className={clsx("grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border", topic !== "All" ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
          <SlidersHorizontal className="h-6 w-6" />
        </button>
      </div>

      {open && (
        <div className="mx-4 mt-2 rounded-[20px] border border-line p-4">
          <label className="block">
            <span className="mb-1.5 block text-footnote text-charcoal-60">Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value as Topic | "All")} className="h-[46px] w-full rounded-full border border-line bg-cream px-4 text-body text-forest outline-none">
              <option value="All">All topics</option>
              {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
        </div>
      )}

      {searching && <p className="mt-4 px-4 text-subhead text-charcoal-60">{list.length} {list.length === 1 ? "result" : "results"}{topic !== "All" ? ` in ${topic}` : ""}</p>}

      <div className="mt-4 flex flex-col gap-2.5 px-4">
        {list.map((f) => {
          const on = expanded === f.q;
          return (
            <div key={f.q} className="rounded-[20px] border border-line">
              <button onClick={() => setExpanded(on ? null : f.q)} aria-expanded={on} className="flex w-full items-center gap-3 p-4 text-left">
                <span className="flex-1 text-body font-semibold">{f.q}</span>
                <ChevronDown className={clsx("h-5 w-5 shrink-0 transition-transform", on && "rotate-180")} />
              </button>
              {on && <p className="px-4 pb-4 text-body text-charcoal/80">{f.a}</p>}
            </div>
          );
        })}
        {!list.length && (
          <div className="pt-2">
            <h3 className="text-title3 font-semibold">No answers found</h3>
            <p className="mt-1.5 text-subhead text-charcoal-60">Try other words, or email us and we&apos;ll help.</p>
          </div>
        )}
      </div>

      <div className="mx-4 mt-6 rounded-[20px] border border-line p-4">
        <p className="text-body font-semibold">Still need help?</p>
        <p className="mt-1 text-subhead text-charcoal-60">Email support@fellowsheap.com and we&apos;ll get back to you within a day.</p>
        <Link href="mailto:support@fellowsheap.com" className="mt-3 block"><Button variant="tinted" className="w-full">Email support</Button></Link>
      </div>

    </div>
  );
}
