"use client";
import Link from "next/link";
import { MessageCircle, Search } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { NavBar, Empty, Avatar, Button } from "@/components/ui";
import { relTime } from "@/lib/format";

export default function Messages() {
  const { conversations, signedIn, loading } = useApp();
  const [q, setQ] = useState("");
  const list = conversations
    .filter((c) => c.lastAt && c.peer.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => +new Date(b.lastAt!) - +new Date(a.lastAt!));

  return (
    <>
      <NavBar title="Messages">
        <label className="flex h-9 items-center gap-1.5 rounded-[10px] bg-charcoal/[.07] px-2">
          <Search className="h-[17px] w-[17px] text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-full flex-1 bg-transparent text-body placeholder:text-charcoal/45 focus:outline-none" aria-label="Search conversations" />
        </label>
      </NavBar>
      {!signedIn ? (
        <Empty icon={<MessageCircle className="h-7 w-7" />} title="Sign in to see messages" text="Your conversations with Fellows and Members live here."
          action={<Link href="/sign-in"><Button variant="tinted" className="h-10 text-subhead">Sign in</Button></Link>} />
      ) : list.length ? (
        <ul className="pt-1">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/messages/${c.id}`} className="flex items-center gap-3 pl-4 active:bg-charcoal/5">
                <div className="relative">
                  {c.unread > 0 && <span className="absolute -left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-forest" aria-label="Unread" />}
                  <Avatar fellow={{ displayName: c.peer.name, photoUrl: c.peer.photoUrl, tone: c.peer.tone }} size={52} />
                </div>
                <div className="hairline min-w-0 flex-1 py-3 pr-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-headline">{c.peer.name}{c.role === "fellow" && <span className="ml-1.5 text-footnote font-normal text-charcoal-60">Member</span>}</span>
                    <span className="shrink-0 text-subhead text-charcoal-60">{relTime(c.lastAt!)}</span>
                  </div>
                  <p className={`line-clamp-2 text-subhead ${c.unread ? "text-charcoal" : "text-charcoal-60"}`}>
                    {c.lastFrom === "system" ? `📅 ${c.lastText}` : c.lastFrom === "me" ? `You: ${c.lastText}` : c.lastText}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : loading ? null : (
        <Empty icon={<MessageCircle className="h-7 w-7" />} title="No messages yet" text="Say hello to a Fellow before you book. Every conversation stays inside Fellowsheap."
          action={<Link href="/discover"><Button variant="tinted" className="h-10 text-subhead">Find a Fellow</Button></Link>} />
      )}
    </>
  );
}
