"use client";
import { useEffect } from "react";
import Link from "next/link";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { dollars } from "@/lib/categories";
import { relTime } from "@/lib/format";
import { Avatar, Empty, Button } from "@/components/ui";
import type { AppNotification } from "@/lib/types";

function describe(n: AppNotification): { text: React.ReactNode; href: string } {
  const who = n.actor?.name ?? "Someone";
  const title = n.campaignTitle ?? "your campaign";
  switch (n.kind) {
    case "donation": return { text: <><b>{n.actor ? who : "An anonymous supporter"}</b> donated {n.amountCents ? dollars(n.amountCents) : ""} to <b>{title}</b>{n.body ? `: “${n.body}”` : ""}</>, href: `/campaign/${n.campaignId}` };
    case "approved": return { text: <><b>{title}</b> was approved and is now live.</>, href: `/campaign/${n.campaignId}` };
    case "rejected": return { text: <><b>{title}</b> needs changes before it can go live.{n.body ? ` Note: ${n.body}` : ""}</>, href: `/fundraise/edit?id=${n.campaignId}` };
    case "request": return { text: <><b>{who}</b> sent you a message request.</>, href: n.threadId ? `/messages/${n.threadId}` : "/messages" };
    case "follow": return { text: <><b>{who}</b> started following you.</>, href: n.actor ? `/u/${n.actor.username ?? n.actor.id}` : "/notifications" };
    case "update": return { text: <><b>{who}</b> posted an update on <b>{title}</b>{n.body ? `: “${n.body}”` : ""}</>, href: `/campaign/${n.campaignId}` };
  }
}

export default function Notifications() {
  const { notifications, loadNotifications, markNotificationsRead, signedIn, me } = useApp();
  useEffect(() => { if (signedIn) loadNotifications().then(() => { if (me.unreadNotifications) markNotificationsRead(); }); }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="flex items-center justify-between px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Notifications</h1>
        <Link href="/profile/notifications" className="text-body text-forest underline underline-offset-4">Settings</Link>
      </div>
      {notifications.length ? (
        <ul className="flex flex-col gap-2.5 px-4 pt-3">
          {notifications.map((n) => {
            const { text, href } = describe(n);
            return (
              <li key={n.id}>
                <Link href={href} className="flex items-start gap-3 rounded-[20px] border border-line p-4">
                  {n.actor ? <Avatar person={n.actor} size={44} /> : <span className="h-11 w-11 shrink-0 rounded-[22%] border border-line" aria-hidden />}
                  <div className="min-w-0 flex-1">
                    <p className={clsx("text-subhead", !n.read && "text-charcoal")}>{text}</p>
                    <p className="mt-1 text-caption text-charcoal-60">{relTime(n.createdAt)}</p>
                  </div>
                  {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-forest" aria-label="Unread" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title="No notifications yet" text="Donations, message requests, new followers and campaign updates show up here."
          action={<Link href="/explore"><Button variant="tinted">Explore campaigns</Button></Link>} />
      )}
    </>
  );
}
