"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";

const sections = [
  { href: "/profile", label: "Account" },
  { href: "/profile/account", label: "Profile" },
  { href: "/profile/password", label: "Password" },
  { href: "/profile/notifications", label: "Notifications" },
  { href: "/profile/blocked", label: "Privacy" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div>
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Settings</h1></div>
      <nav className="text-tabs no-scrollbar mx-4 mb-4 mt-2" aria-label="Settings">
        {sections.map(section => <Link key={section.href} href={section.href} className="text-tab"
          aria-current={path === section.href ? "page" : undefined}>{section.label}</Link>)}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
