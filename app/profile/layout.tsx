"use client";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import Settings from "./page";

/** Desktop: the settings list on the left, the chosen setting on the right. Phones: one page at a time. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const root = path === "/profile";
  return (
    <div className="lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-x-10">
      <div className="hidden lg:sticky lg:top-6 lg:block lg:max-h-[calc(100dvh-140px)] lg:overflow-y-auto lg:no-scrollbar"><Settings /></div>
      <div className={clsx("min-w-0", root && "lg:hidden")}>{children}</div>
      {root && (
        <div className="hidden min-h-[420px] place-items-center rounded-[20px] border border-line p-8 text-center lg:grid">
          <div>
            <p className="text-title3 font-semibold">Choose a setting</p>
            <p className="mt-1 text-subhead text-charcoal-60">Pick an option on the left to change it here.</p>
          </div>
        </div>
      )}
    </div>
  );
}
