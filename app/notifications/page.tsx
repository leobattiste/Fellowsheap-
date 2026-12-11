"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { dollars } from "@/lib/categories";
import { relTime } from "@/lib/format";
import { Avatar, Empty, Button } from "@/components/ui";
import type { AppNotification } from "@/lib/types";
import { PullToRefresh } from "@/components/motion";

/** Today, This week, Earlier. */
function groups(list: AppNotification[]): [string, AppNotification[]][] {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const week = +today - 6 * 864e5;
  const out: [string, AppNotification[]][] = [["Today", []], ["This week", []], ["Earlier", []]];
  for (const n of list) { const t = +new Date(n.createdAt); out[t >= +today ? 0 : t >= week ? 1 : 2][1].push(n); }
  return out.filter(([, items]) => items.length);
}

function describe(n: AppNotification): { text: React.ReactNode; href: string } {
  const who = n.actor?.name ?? "Someone";
  const title = n.campaignTitle ?? "your campaign";
  switch (n.kind) {
    case "donation": return { text: <><b>{n.actor ? who : "An anonymous supporter"}</b> donated {n.amountCents ? dollars(n.amountCents) : ""} to <b>{title}</b>{n.body ? `: “${n.body}”` : ""}</>, href: "/bookings" };
    case "approved": return { text: <><b>{title}</b> was approved and is now live.</>, href: "/profile/services" };
    case "rejected": return { text: <><b>{title}</b> needs changes before it can go live.{n.body ? ` Note: ${n.body}` : ""}</>, href: "/profile/services" };
    case "request": return { text: <><b>{who}</b> sent you a message request.</>, href: n.threadId ? `/messages/${n.threadId}` : "/messages" };
    case "follow": return { text: <><b>{who}</b> started following you.</>, href: n.actor ? `/u/${n.actor.username ?? n.actor.id}` : "/notifications" };
    case "update": return { text: <><b>{who}</b> posted an update on <b>{title}</b>{n.body ? `: “${n.body}”` : ""}</>, href: "/explore" };
    case "booking": {
      const [status, svc, id] = (n.body ?? "").split("|");
      const verb: Record<string, string> = { requested: "requested to book", accepted: "accepted your request for", declined: "declined your request for", paid: "paid for", completed: "marked complete", cancelled: "cancelled", refunded: "refunded" };
      return { text: <><b>{who}</b> {verb[status] ?? "updated"} <b>{svc || "a booking"}</b>{status === "paid" && n.amountCents ? ` (${dollars(n.amountCents)})` : ""}.</>, href: id ? `/bookings?b=${id}` : "/bookings" };
    }
    case "review": { const [stars, sid] = (n.body ?? "").split("|"); return { text: <><b>{who}</b> left you a {stars}-star review.</>, href: sid ? `/service/${sid}` : "/bookings" }; }
    case "service_approved": return { text: <>Your service <b>{n.body}</b> was approved and is live.</>, href: "/profile/services" };
    case "service_rejected": return { text: <>Your service <b>{n.body}</b> wasn&apos;t approved.</>, href: "/profile/services" };
    default: return { text: <>{n.body}</>, href: "/notifications" };
  }
}

export default function Notifications() {
  const { notifications, loadNotifications, markNotificationsRead, signedIn, me } = useApp();
  // Remember what was new when the page opened, so the dots stay for this visit even after we mark them read
  const [fresh, setFresh] = useState<Set<string> | null>(null);
  useEffect(() => { if (fresh === null && notifications.length) setFresh(new Set(notifications.filter((n) => !n.read).map((n) => n.id))); }, [notifications, fresh]);
  useEffect(() => { if (signedIn) loadNotifications().then(() => { if (me.unreadNotifications) setTimeout(markNotificationsRead, 400); }); }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  const isNew = (n: { id: string; read: boolean }) => !n.read || Boolean(fresh?.has(n.id));

  return (
    <PullToRefresh onRefresh={loadNotifications}>
      <div className="flex items-center justify-between px-4 pb-1 pt-0.5">
        <h1 className="text-largetitle font-bold">Notifications</h1>
        <Link href="/profile/notifications" className="text-body text-forest underline underline-offset-4">Settings</Link>
      </div>
      {notifications.length ? groups(notifications).map(([label, items]) => (
        <section key={label} className="pt-5 first:pt-3">
        <h2 className="mb-2.5 px-4 text-title3 font-semibold">{label}</h2>
        <ul className="flex flex-col gap-2.5 px-4">
          {items.map((n) => {
            const { text, href } = describe(n);
            return (
              <li key={n.id}>
                <Link href={href} className={clsx("flex items-start gap-3 rounded-[20px] border p-4", isNew(n) ? "border-forest" : "border-line")}>
                  {n.actor ? <Avatar person={n.actor} size={44} /> : <Avatar person={{ id: n.id, name: "Anonymous" }} size={44} />}
                  <div className="min-w-0 flex-1">
                    <p className={clsx("text-subhead", isNew(n) && "text-charcoal")}>{text}</p>
                    <p className="mt-1 text-caption text-charcoal-60">{relTime(n.createdAt)}</p>
                  </div>
                  {isNew(n) && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-alert" aria-label="Unread" />}
                </Link>
              </li>
            );
          })}
        </ul>
        </section>
      )) : (
        <Empty title="No notifications yet" text="Donations, message requests, new followers and campaign updates show up here."
          action={<Link href="/explore"><Button variant="tinted">Find campaigns</Button></Link>} />
      )}
    </PullToRefresh>
  );
}
