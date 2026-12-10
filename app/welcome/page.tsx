"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass, HandHelping, MessageCircle } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui";

export default function Welcome() {
  const { finishOnboarding } = useApp();
  const router = useRouter();
  const go = (to: string) => { finishOnboarding(); router.replace(to); };

  return (
    <div className="flex min-h-[100dvh] flex-col px-7 pb-[calc(24px+var(--safe-bottom))] pt-[calc(40px+var(--safe-top))]">
      <div className="text-[28px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</div>

      <h1 className="mt-16 text-[40px] font-bold leading-[44px] tracking-tight">Help college students afford the essentials.</h1>
      <p className="mt-4 text-body text-charcoal-60">
        Students raise money for groceries, rent, books and other everyday needs, so they can stay focused on their education. Anyone can give, connect and cheer them on.
      </p>

      <ul className="mt-9 flex flex-col gap-2.5">
        {[
          { Icon: Compass, t: "Donate", d: "Find campaigns from verified college students." },
          { Icon: HandHelping, t: "Fundraise", d: "Verify your school email and ask for help with an essential need." },
          { Icon: MessageCircle, t: "Connect", d: "Send encouragement and advice privately. No donation needed, and no reply owed." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="flex gap-4 rounded-[20px] border border-line p-4">
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-forest" />
            <div>
              <div className="text-headline font-semibold">{t}</div>
              <div className="text-subhead text-charcoal-60">{d}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex-1 lg:hidden" />
      <p className="mt-8 text-center lg:mt-10 lg:text-left text-footnote text-charcoal-60">
        Every campaign is reviewed before it goes live. <Link href="/legal/about" className="text-forest underline underline-offset-2">How Fellowsheap works</Link>
      </p>
      <div className="mt-4 grid gap-2.5 lg:max-w-[380px]">
        <Button onClick={() => go("/explore")}>Explore campaigns</Button>
        <Button variant="tinted" onClick={() => go("/fundraise")}>Start a campaign</Button>
        <button onClick={() => go("/sign-in")} className="h-[46px] text-body font-normal text-forest">I already have an account</button>
      </div>
    </div>
  );
}
