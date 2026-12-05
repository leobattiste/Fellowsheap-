"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserCircle, UsersGroup, Heart, CalendarDays, MessageCircle, Bell, Menu, Settings2, LogOut } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Toast, Sheet } from "./ui";

const TABS = [
  { href: "/discover", label: "Fellows", Icon: UsersGroup },
  { href: "/messages", label: "Messages", Icon: MessageCircle },
  { href: "/bookings", label: "Bookings", Icon: CalendarDays },
  { href: "/saved", label: "Bookmarks", Icon: Heart },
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
              <UserCircle className="h-6 w-6" />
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
        className={clsx("app-scroll no-scrollbar", showTabs && "pb-[calc(24px+var(--safe-bottom))]")}
        style={showTabs ? ({ "--safe-top": "0px" } as React.CSSProperties) : undefined}
      >{children}</main>
      <Toast text={toast} />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu" hideTitle detent="medium">
        <nav className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2" aria-label="Main">
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href || path.startsWith(href + "/");
            return (
              <div key={href}>
              <Link href={href} onClick={() => setMenu(false)} aria-current={active ? "page" : undefined}
                className={clsx("flex min-h-[46px] items-center gap-3 px-4 py-3 transition-colors",
                  active ? "text-forest" : "text-charcoal/60")}>
                <Icon className="h-6 w-6" />
                <span className="flex-1 text-body font-normal">{label}</span>
                {href === "/messages" && unread > 0 && (
                  <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-forest px-1.5 text-[12px] font-semibold text-cream">{unread}</span>
                )}
              </Link>
              {(href === "/discover" || href === "/saved") && <div className="mx-4 my-1 h-px bg-line" />}
              </div>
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
