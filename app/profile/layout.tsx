"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";

const sections = [
  { href: "/profile", label: "Account" },
  { href: "/profile/account", label: "Profile" },
  { href: "/profile/services", label: "Services" },
  { href: "/profile/password", label: "Password" },
  { href: "/profile/notifications", label: "Notifications" },
  { href: "/profile/blocked", label: "Privacy" },
  { href: "/profile/settings", label: "Settings" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-w-0">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Settings</h1></div>
      <nav className="text-tabs no-scrollbar mx-4 mb-4 mt-2" aria-label="Settings">
        {sections.map(section => <Link key={section.href} href={section.href} className="text-tab"
          onClick={() => { const active = document.activeElement; if (active instanceof HTMLElement && active.matches("input, textarea, select")) active.blur(); }}
          aria-current={path === section.href || (section.href === "/profile/services" && path.startsWith("/profile/services")) ? "page" : undefined}>{section.label}</Link>)}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
