"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Search, X, SlidersHorizontal, ChevronDown } from "@/components/hi";
import { Button } from "@/components/ui";

type Topic = "Getting started" | "Offering services" | "Booking" | "Payments" | "Safety" | "Account";
const TOPICS: Topic[] = ["Getting started", "Offering services", "Booking", "Payments", "Safety", "Account"];

const FAQS: { topic: Topic; q: string; a: string }[] = [
  { topic: "Getting started", q: "What is Rent a College Student?", a: "A marketplace where you can hire verified college students for everyday help, skills and companionship, and where students earn money on their own schedule." },
  { topic: "Getting started", q: "Do I need an account?", a: "You can browse services without one. You need an account to book, message or offer services." },
  { topic: "Getting started", q: "Is there a separate account for students and clients?", a: "No. Everyone signs up the same way. Students verify a school email in Settings to offer services, and can also book other students." },
  { topic: "Offering services", q: "Who can offer services?", a: "College students aged 18 or older who verify a school email address." },
  { topic: "Offering services", q: "How do I add a service?", a: "Go to Settings, then Services, and tap Add service. Pick a category, set an hourly or fixed price, choose where you work and when you're available." },
  { topic: "Offering services", q: "Why is my service in review?", a: "Services with a subcategory you added yourself are reviewed before they go live, to keep everything lawful and safe. Services in a listed subcategory go live right away." },
  { topic: "Offering services", q: "What isn't allowed?", a: "Anything illegal or sexual, work that needs a license you don't have, dangerous work, and academic dishonesty such as doing someone's graded assignments." },
  { topic: "Booking", q: "How do I book a student?", a: "Open a service, tap Request to book, choose a time and add details. You'll pay once the student accepts." },
  { topic: "Booking", q: "Can I cancel?", a: "Yes, before the job starts, from Bookings. If you've already paid, you're refunded." },
  { topic: "Booking", q: "How do reviews work?", a: "After you mark a booking complete, you can leave a 1 to 5 star review. Reviews show on the student's services." },
  { topic: "Payments", q: "When do I pay?", a: "When the student accepts your request. The money is held until you mark the job complete." },
  { topic: "Payments", q: "How do students get paid?", a: "Set up payouts in Settings. When the client marks a job complete, the full booking amount goes to your Stripe account and then your bank." },
  { topic: "Payments", q: "What are the fees?", a: "There are no booking fees. Clients pay the listed price and students keep all of it. Students pay a one-time application fee when they apply to offer services." },
  { topic: "Safety", q: "Is companionship really platonic?", a: "Yes. Companionship is non-sexual and meets in public places or online. Anything else breaks our rules and gets the account removed." },
  { topic: "Safety", q: "How do I report something?", a: "Use Report on any service, profile or conversation. If a job went wrong, report it before marking the booking complete." },
  { topic: "Safety", q: "Someone asked me to pay outside the app", a: "Don't. Payments outside the app aren't protected. Report the message and we'll look into it." },
  { topic: "Account", q: "How do I delete my account?", a: "Go to Settings and choose Delete account." },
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
