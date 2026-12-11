"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserCircle, Compass, Heart, PlusSign, MessageCircle, Bell, Menu, Settings2, LogOut, LifeBuoy, Info, Healthcare, HeartHandshakeAlt } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Toast, Sheet } from "./ui";

const TABS = [
  { href: "/explore", label: "Donate", Icon: Compass },
  { href: "/fundraise", label: "Fundraise", Icon: PlusSign },
  { href: "/messages", label: "Messages", Icon: MessageCircle },
  { href: "/saved", label: "Bookmarks", Icon: Heart },
  { href: "/donations", label: "Donations", Icon: Healthcare },
  { href: "/profile", label: "Settings", Icon: Settings2 },
  { href: "/legal/about", label: "About", Icon: Info },
  { href: "/legal/partnership", label: "Partnership", Icon: HeartHandshakeAlt },
  { href: "/help", label: "FAQs", Icon: LifeBuoy },
];


/** Desktop width for each page. See DESIGN.md › Layout. */
function pageWidth(path: string) {
  if (path === "/explore" || path === "/saved" || path === "/donations" || path.startsWith("/u/") || path === "/discover") return "page-wide";
  if (path.startsWith("/campaign/") || path === "/fundraise") return "page-split";
  if (path.startsWith("/fundraise/edit")) return "page-form";
  if (path.startsWith("/messages") || path.startsWith("/profile") || path.startsWith("/admin")) return "page-pane";
  return "page-narrow";
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const on = () => setOffline(!navigator.onLine);
    on(); window.addEventListener("online", on); window.addEventListener("offline", on);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);
  const path = usePathname();
  const router = useRouter();
  const { toast, unread, onboarded, hydrated, session, signOut, showToast, me, signedIn, loading } = useApp();
  const showTabs = path !== "/welcome";

  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); window.scrollTo(0, 0); }, [path]);

  useEffect(() => {
    if (hydrated && !onboarded && path !== "/" && path !== "/welcome" && path !== "/sign-in" && path !== "/reset-password" && !path.startsWith("/legal") && !path.startsWith("/campaign/") && !path.startsWith("/u/")) router.replace("/welcome");
  }, [hydrated, onboarded, path, router]);

  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [path]);
  const inNotifs = path === "/notifications";
  const publicProfile = signedIn && me.id ? `/u/${me.username ?? me.id}` : "/sign-in";
  const PRIVATE = ["/saved", "/messages", "/profile", "/notifications", "/donations"];
  const tabs = signedIn ? TABS : TABS.filter((t) => !PRIVATE.includes(t.href));
  const sepAfter = signedIn ? ["/fundraise", "/donations", "/profile", "/help"] : ["/fundraise", "/help"];
  useEffect(() => {
    if (hydrated && !loading && !signedIn && PRIVATE.some((p) => path === p || path.startsWith(p + "/"))) router.replace("/sign-in");
  }, [hydrated, loading, signedIn, path, router]); // eslint-disable-line react-hooks/exhaustive-deps
  const iconBtn = "relative grid h-[46px] w-[46px] place-items-center rounded-full text-forest";

  if (path === "/") return <>{children}<Toast text={toast} /></>;

  return (
    <div className="app-frame flex flex-col">
      {showTabs && (
        <header className="relative z-40 shrink-0 bg-cream pb-3 pt-[calc(var(--safe-top)+12px)]">
          <div className="header-inner flex items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link href="/explore" className="flex items-center" aria-label="Fellowsheap home">
              <span className="text-[24px] leading-none" style={{ fontFamily: "Sunshiney, cursive" }}>Fellowsheap</span>
            </Link>
            <nav className="hidden items-center border-b border-line lg:flex" aria-label="Primary">
              {[{ href: "/explore", label: "Donate" }, { href: "/fundraise", label: "Fundraise" }, ...(signedIn ? [{ href: "/messages", label: "Messages" }] : [])].map((l) => {
                const on = path === l.href || path.startsWith(l.href + "/");
                return (
                  <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
                    className={clsx("relative flex h-[46px] w-32 flex-none items-center justify-center border-b py-2 text-body -mb-px", on ? "border-black text-black" : "border-transparent text-charcoal/60 hover:text-forest")}>
                    {l.label}
                    {l.href === "/messages" && unread > 0 && <span className="absolute right-1.5 top-2 h-2 w-2 rounded-full bg-alert" />}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="-mr-[11px] flex items-center">
            {signedIn ? (
              <>
                <Link href={publicProfile} aria-label="My profile" aria-current={path === publicProfile ? "page" : undefined} className={iconBtn}>
                  <UserCircle className="h-6 w-6" />
                </Link>
                <Link href="/notifications" aria-label="Notifications" aria-current={inNotifs ? "page" : undefined} className={iconBtn}>
                  <Bell className="h-6 w-6" />
                  {me.unreadNotifications > 0 && <span className="absolute right-[11px] top-[10px] h-2.5 w-2.5 rounded-full bg-alert" />}
                </Link>
              </>
            ) : (
              <Link href="/sign-in" className="mr-1 grid h-[46px] place-items-center rounded-full px-3 text-body text-forest">Sign in</Link>
            )}
            <button onClick={() => setMenu(true)} aria-label="Menu" aria-expanded={menu} aria-haspopup="dialog" className={iconBtn}>
              <Menu className="h-6 w-6" />
              {unread > 0 && <span className="absolute right-[9px] top-[9px] h-2.5 w-2.5 rounded-full bg-alert" />}
            </button>
          </div>
          </div>
        </header>
      )}
      <main
        ref={scrollRef}
        className={clsx("app-scroll no-scrollbar", showTabs && "pt-[30px] pb-[calc(24px+var(--safe-bottom))]")}
        style={showTabs ? ({ "--safe-top": "0px" } as React.CSSProperties) : undefined}
      ><div className={clsx("page", pageWidth(path))}>{children}</div></main>
      {offline && (
        <div className="fixed inset-x-0 top-0 z-[65] mx-auto w-full max-w-[430px] border-b border-line bg-cream px-4 py-2 text-center text-footnote md:max-w-[760px] lg:max-w-none" role="status">
          You&apos;re offline. Some things won&apos;t load until you reconnect.
        </div>
      )}
      <Toast text={toast} />
      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu" hideTitle detent="auto" desktopMenu>
        <nav className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2" aria-label="Main">
          {tabs.map(({ href, label, Icon }) => {
            const active = path === href || path.startsWith(href + "/");
            return (
              <div key={href}>
              <Link href={href} onClick={() => setMenu(false)} aria-current={active ? "page" : undefined}
                className={clsx("flex min-h-[52px] items-center gap-3 px-4 py-4 transition-colors",
                  active ? "text-forest" : "text-charcoal/60")}>
                <Icon className="h-6 w-6" />
                <span className="flex-1 text-body font-normal">{label}</span>
                {href === "/messages" && unread > 0 && (
                  <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-alert px-1.5 text-[18px] font-semibold text-cream">{unread}</span>
                )}
              </Link>
              {sepAfter.includes(href) && <div className="mx-4 h-px bg-line" />}
              </div>
            );
          })}
          {!signedIn && (
            <Link href="/sign-in" onClick={() => setMenu(false)} className="flex min-h-[52px] items-center gap-3 px-4 py-4 text-forest">
              <UserCircle className="h-6 w-6" />
              <span className="flex-1 text-body font-normal">Sign in or create account</span>
            </Link>
          )}
          {session && (
            <button onClick={() => { setMenu(false); signOut().then(() => showToast("Signed out")); }}
              className="flex min-h-[52px] items-center gap-3 px-4 py-4 text-left text-[#D92D20]">
              <LogOut className="h-6 w-6" />
              <span className="flex-1 text-body font-normal">Sign out</span>
            </button>
          )}
        </nav>
      </Sheet>
    </div>
  );
}
