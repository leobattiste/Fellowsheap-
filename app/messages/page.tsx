"use client";
import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { MessageCircle } from "@/components/hi";
import { useApp } from "@/lib/store";
import { PullToRefresh } from "@/components/motion";
import { Empty, Avatar, Button } from "@/components/ui";
import { relTime } from "@/lib/format";

export default function Messages() {
  const { threads, signedIn, loading, refresh } = useApp();
  const [tab, setTab] = useState<"inbox" | "requests">("inbox");
  const withLast = threads.map((t) => {
    const m = t.messages[t.messages.length - 1];
    return t.lastAt || !m ? t : { ...t, lastAt: m.at, lastText: m.text, lastFromMe: m.fromMe };
  });
  const requests = withLast.filter((t) => t.status === "request" && !t.requestedByMe);
  const inbox = withLast.filter((t) => !(t.status === "request" && !t.requestedByMe));
  const list = (tab === "inbox" ? inbox : requests).filter((t) => t.lastAt);

  return (
    <PullToRefresh onRefresh={refresh}>
    <>
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Messages</h1></div>
      {signedIn && (
        <div role="tablist" className="mt-2 flex gap-2 px-4">
          {(["inbox", "requests"] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={clsx("h-[46px] rounded-full border px-5 text-body", tab === t ? "border-forest bg-forest text-cream" : "border-line text-forest")}>
              {t === "inbox" ? "Inbox" : `Requests${requests.length ? ` (${requests.length})` : ""}`}
            </button>
          ))}
        </div>
      )}
      {!signedIn ? (
        <Empty icon={<MessageCircle className="h-6 w-6" />} title="Sign in to see messages" text="Students and supporters can message each other privately."
          action={<Link href="/sign-in"><Button variant="tinted">Sign in</Button></Link>} />
      ) : list.length ? (
        <ul className="flex flex-col gap-2.5 px-4 pt-3">
          {tab === "requests" && <p className="pb-1 text-subhead text-charcoal-60">Messages from people you haven&apos;t talked with yet. You never have to respond, and you can decline or block anyone.</p>}
          {list.map((t) => (
            <li key={t.id}>
              <Link href={`/messages/${t.id}`} className="row-card flex items-center gap-3 rounded-[20px] border border-line p-4">
                <Avatar person={t.peer} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1 truncate text-headline font-semibold">{t.peer.name}</span>
                    <span className="shrink-0 text-footnote text-charcoal-60">{relTime(t.lastAt!)}</span>
                  </div>
                  <p className={clsx("line-clamp-2 text-subhead", t.unread && !t.lastFromMe ? "text-charcoal" : "text-charcoal-60")}>
                    {t.lastFromMe ? `You: ${t.lastText}` : t.lastText}
                  </p>
                  {t.status === "request" && t.requestedByMe && <p className="mt-0.5 text-footnote text-charcoal-60">Request sent</p>}
                </div>
                {t.unread > 0 && !t.lastFromMe && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-alert" aria-label="Unread" />}
              </Link>
            </li>
          ))}
        </ul>
      ) : loading ? null : (
        <Empty icon={<MessageCircle className="h-6 w-6" />}
          title={tab === "inbox" ? "No messages yet" : "No requests"}
          text={tab === "inbox" ? "Message a student from their campaign to share encouragement or advice." : "New message requests from people you don't know show up here."}
          action={tab === "inbox" ? <Link href="/explore"><Button variant="tinted">Explore campaigns</Button></Link> : undefined} />
      )}
    </>
    </PullToRefresh>
  );
}
