"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Compass, Heart, CalendarDays, MessageCircle, UserRound } from "lucide-react";
import { useApp } from "@/lib/store";
import { Toast } from "./ui";

const TABS = [
  { href: "/discover", label: "Discover", Icon: Compass },
  { href: "/saved", label: "Saved", Icon: Heart },
  { href: "/bookings", label: "Bookings", Icon: CalendarDays },
  { href: "/messages", label: "Messages", Icon: MessageCircle },
  { href: "/profile", label: "Profile", Icon: UserRound },
];

const TABBED = ["/discover", "/saved", "/bookings", "/messages", "/profile", "/dashboard", "/admin"];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { toast, conversations, onboarded, hydrated } = useApp();
  const showTabs = TABBED.some((t) => path === t || (path.startsWith(t + "/") && !path.startsWith("/messages/")));
  const unread = conversations.reduce((n, c) => n + c.unread, 0);

  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [path]);

  useEffect(() => {
    if (hydrated && !onboarded && path !== "/welcome" && path !== "/sign-in" && path !== "/reset-password" && !path.startsWith("/legal")) router.replace("/welcome");
  }, [hydrated, onboarded, path, router]);

  return (
    <div className="app-frame">
      <main ref={scrollRef} className={clsx("app-scroll no-scrollbar", showTabs && "pb-[calc(96px+var(--safe-bottom))]")}>{children}</main>
      <Toast text={toast} />
      <StatusBar />
      {showTabs && (
        <nav className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(10px+var(--safe-bottom))]" aria-label="Tabs">
          <div className="material-thin pointer-events-auto flex w-full max-w-[400px] items-stretch justify-between rounded-full p-1 shadow-[0_8px_32px_rgba(36,36,36,.16),inset_0_0_0_.5px_rgba(255,255,255,.7),inset_0_.5px_0_rgba(255,255,255,.9)]">
            {TABS.map(({ href, label, Icon }) => {
              const active = path === href || path.startsWith(href + "/") || (href === "/profile" && (path.startsWith("/dashboard") || path.startsWith("/admin")));
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  className={clsx("relative flex flex-1 flex-col items-center justify-center gap-[2px] rounded-full py-[7px] transition-colors duration-200",
                    active ? "bg-forest/[.09] text-forest" : "text-charcoal/70")}>
                  <span className="relative">
                    <Icon className={clsx("h-[23px] w-[23px]", active && "fill-forest/15")} strokeWidth={active ? 2.3 : 1.9} />
                    {href === "/messages" && unread > 0 && (
                      <span className="absolute -right-2 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#2B2B2B] px-1 text-[11px] font-semibold text-white">{unread}</span>
                    )}
                  </span>
                  <span className="text-[10px] font-semibold">{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

/* Desktop preview only: iPhone status bar + Dynamic Island */
function StatusBar() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""));
    f(); const i = setInterval(f, 15000); return () => clearInterval(i);
  }, []);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[70] hidden h-[50px] items-center justify-between px-8 pt-1 text-[15px] font-semibold sm:flex" aria-hidden>
      <span className="w-14 text-center tabular-nums">{t}</span>
      <span className="absolute left-1/2 top-[11px] h-[34px] w-[120px] -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <svg width="18" height="11" viewBox="0 0 18 11"><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5" width="3" height="6" rx="1" fill="currentColor"/><rect x="10" y="2.5" width="3" height="8.5" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="11" rx="1" fill="currentColor"/></svg>
        <svg width="16" height="11" viewBox="0 0 16 11"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.1-1.2A10 10 0 0 0 8 .5 10 10 0 0 0 .9 3.4L2 4.6a8.4 8.4 0 0 1 6-2.4Zm0 3.3c1.4 0 2.6.5 3.6 1.4l1.1-1.2A7 7 0 0 0 8 3.9a7 7 0 0 0-4.7 1.8l1.1 1.2c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c-.6 0-1.1.2-1.5.6L8 11l1.5-1.6c-.4-.4-.9-.6-1.5-.6Z" fill="currentColor"/></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" stroke="currentColor" strokeOpacity=".4" fill="none"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><path d="M24 4v4a2 2 0 0 0 0-4Z" fill="currentColor" fillOpacity=".5"/></svg>
      </span>
    </div>
  );
}
