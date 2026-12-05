"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, CalendarCheck, Sprout } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Button, Portrait } from "@/components/ui";

export default function Welcome() {
  const { finishOnboarding, fellows } = useApp();
  const router = useRouter();
  const go = (to: string) => { finishOnboarding(); router.replace(to); };
  const faces = fellows.slice(0, 5);

  return (
    <div className="flex min-h-[100dvh] flex-col sm:min-h-full px-7 pb-[calc(24px+var(--safe-bottom))] pt-[calc(40px+var(--safe-top))]">
      <div className="font-serif text-[22px] font-semibold tracking-tight text-forest">fellowsheap.</div>

      {/* Fanned stack of Fellows — the welcome moment */}
      <div className="relative mx-auto mt-8 h-[200px] w-[300px]" aria-hidden>
        {faces.map((f, i) => {
          const mid = (faces.length - 1) / 2;
          const off = i - mid;
          return (
            <div key={f.id} className="absolute left-1/2 top-2 h-[170px] w-[124px] overflow-hidden rounded-[20px] shadow-[0_14px_30px_-10px_rgba(36,36,36,.45)] ring-[3px] ring-cream"
              style={{ transform: `translateX(calc(-50% + ${off * 58}px)) translateY(${Math.abs(off) * 14}px) rotate(${off * 7}deg)`, zIndex: 10 - Math.abs(off) }}>
              <Portrait fellow={f} className="h-full w-full" />
            </div>
          );
        })}
      </div>

      <h1 className="mt-8 font-serif text-[40px] font-semibold leading-[44px] tracking-tight">Good company, on your terms.</h1>
      <p className="mt-3 text-body text-charcoal-60">
        Discover and book people who share your interests. Meet in person, talk online, explore somewhere new, or just spend time together.
      </p>

      <ul className="mt-7 space-y-5">
        {[
          { Icon: Search, t: "Discover", d: "Find people by interest, location, availability and activity." },
          { Icon: CalendarCheck, t: "Connect", d: "Book a Fellow for an event, a conversation or an everyday plan." },
          { Icon: Sprout, t: "Become a Fellow", d: "List yourself for free, set your rates and choose your hours." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="flex gap-4">
            <Icon className="h-6 w-6 mt-0.5 shrink-0 text-forest" strokeWidth={1.8} />
            <div>
              <div className="text-headline">{t}</div>
              <div className="text-subhead text-charcoal-60">{d}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex-1" />
      <p className="mt-8 text-center text-footnote text-charcoal-60">
        A space for platonic connection only. Adults 18+. <Link href="/legal/guidelines" className="text-forest underline-offset-2 hover:underline">Community guidelines</Link>
      </p>
      <div className="mt-4 grid gap-2.5">
        <Button onClick={() => go("/discover")}>Find a Fellow</Button>
        <Button variant="tinted" onClick={() => go("/dashboard/listing")}>Become a Fellow</Button>
        <button onClick={() => go("/sign-in")} className="h-[46px] text-body font-normal text-forest">I already have an account</button>
      </div>
    </div>
  );
}
