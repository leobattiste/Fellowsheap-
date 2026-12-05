"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Compass, Heart, CalendarDays, MessageCircle, UserRound, Bell, Menu, Settings2, LogOut } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Toast, Sheet } from "./ui";

const TABS = [
  { href: "/discover", label: "Discover", Icon: Compass },
  { href: "/saved", label: "Saved", Icon: Heart },
  { href: "/messages", label: "Messages", Icon: MessageCircle },
  { href: "/bookings", label: "Bookings", Icon: CalendarDays },
  { href: "/profile", label: "Settings", Icon: Settings2 },
];

const TABBED = ["/discover", "/saved", "/bookings", "/messages", "/profile", "/dashboard", "/admin"];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { toast, conversations, onboarded, hydrated, session, signOut, showToast, me, listing } = useApp();
  const showTabs = TABBED.some((t) => path === t || (path.startsWith(t + "/") && !path.startsWith("/messages/")));
  const unread = conversations.reduce((n, c) => n + c.unread, 0);

  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); window.scrollTo(0, 0); }, [path]);

  useEffect(() => {
    if (hydrated && !onboarded && path !== "/welcome" && path !== "/sign-in" && path !== "/reset-password" && !path.startsWith("/legal")) router.replace("/welcome");
  }, [hydrated, onboarded, path, router]);

  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [path]);
  const inNotifs = path.startsWith("/profile/notifications");
  const inProfile = !inNotifs && (path.startsWith("/profile") || path.startsWith("/dashboard") || path.startsWith("/admin"));

  const publicProfile = me.isFellow || listing ? "/fellow/me" : "/profile";
  const iconBtn = (active: boolean) =>
    clsx("relative grid h-[46px] w-[46px] place-items-center rounded-full transition-colors duration-200",
      "text-forest");

  return (
    <div className="app-frame flex flex-col">
      {showTabs && (
        <header className="sticky top-0 z-40 flex shrink-0 items-center justify-between bg-cream px-4 pb-3 pt-[calc(var(--safe-top)+12px)]">
          <Link href="/discover" className="flex items-center" aria-label="Fellowsheap home">
            <span className="text-body font-normal">Fellowsheap</span>
          </Link>
          <div className="-mr-[11px] flex items-center">
            <Link href={publicProfile} aria-label="My profile" aria-current={path === publicProfile ? "page" : undefined} className={iconBtn(inProfile)}>
              <UserRound className="h-6 w-6" />
            </Link>
            <Link href="/profile/notifications" aria-label="Notifications" aria-current={inNotifs ? "page" : undefined} className={iconBtn(inNotifs)}>
              <Bell className="h-6 w-6" />
            </Link>
            <button onClick={() => setMenu(true)} aria-label="Menu" className={iconBtn(false)}>
              <Menu className="h-6 w-6" />
              {unread > 0 && <span className="absolute right-[9px] top-[9px] h-2.5 w-2.5 rounded-full bg-forest" />}
            </button>
          </div>
        </header>
      )}
      <main
        ref={scrollRef}
        className={clsx("app-scroll no-scrollbar", showTabs && "sm:!h-auto sm:min-h-0 sm:flex-1 pb-[calc(24px+var(--safe-bottom))]")}
        style={showTabs ? ({ "--safe-top": "0px" } as React.CSSProperties) : undefined}
      >{children}</main>
      <Toast text={toast} />
      <StatusBar />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu" detent="medium">
        <nav className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2" aria-label="Main">
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href || path.startsWith(href + "/");
            return (
              <Link key={href} href={href} onClick={() => setMenu(false)} aria-current={active ? "page" : undefined}
                className={clsx("flex min-h-[46px] items-center gap-3 px-4 py-3 transition-colors",
                  active ? "text-forest" : "text-charcoal/60")}>
                <Icon className="h-6 w-6" />
                <span className="flex-1 text-body font-normal">{label}</span>
                {href === "/messages" && unread > 0 && (
                  <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-forest px-1.5 text-[12px] font-semibold text-cream">{unread}</span>
                )}
              </Link>
            );
          })}
          {session && (
            <button onClick={() => { setMenu(false); signOut().then(() => showToast("Signed out")); }}
              className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-[#D92D20]">
              <LogOut className="h-6 w-6" />
              <span className="flex-1 text-body font-normal">Sign out</span>
            </button>
          )}
        </nav>
      </Sheet>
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
