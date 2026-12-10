"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import Messages from "./page";

/** Desktop: inbox on the left, the open conversation on the right. Phones: one page at a time. */
export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const root = path === "/messages";
  return (
    <div className="lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-x-8">
      <div className="hidden lg:sticky lg:top-6 lg:block lg:max-h-[calc(100dvh-140px)] lg:overflow-y-auto lg:no-scrollbar"><Messages /></div>
      <div className={clsx("min-w-0 lg:rounded-[20px] lg:border lg:border-line lg:pt-4", root && "lg:hidden")}>{children}</div>
      {root && (
        <div className="hidden min-h-[420px] place-items-center rounded-[20px] border border-line p-8 text-center lg:grid">
          <div>
            <p className="text-title3 font-semibold">Select a conversation</p>
            <p className="mt-1 text-subhead text-charcoal-60">Choose a message on the left to read and reply. To start a new one, open a campaign and choose Message.</p>
            <Link href="/explore" className="mt-4 inline-flex h-[46px] items-center rounded-full border border-line px-5 text-body text-forest">Find campaigns</Link>
          </div>
        </div>
      )}
    </div>
  );
}
