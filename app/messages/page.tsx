"use client";
import Link from "next/link";
import { MessageCircle, Search } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { NavBar, Empty, Avatar, Button } from "@/components/ui";
import { relTime } from "@/lib/format";

export default function Messages() {
  const { conversations, fellow } = useApp();
  const [q, setQ] = useState("");
  const list = conversations
    .map((c) => ({ c, f: fellow(c.fellowId), last: c.messages[c.messages.length - 1] }))
    .filter((x) => x.f && x.last && x.f.displayName.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => +new Date(b.last.at) - +new Date(a.last.at));

  return (
    <>
      <NavBar title="Messages">
        <label className="flex h-9 items-center gap-1.5 rounded-[10px] bg-charcoal/[.07] px-2">
          <Search className="h-[17px] w-[17px] text-charcoal-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-full flex-1 bg-transparent text-body placeholder:text-charcoal/45 focus:outline-none" aria-label="Search conversations" />
        </label>
      </NavBar>
      {list.length ? (
        <ul className="pt-1">
          {list.map(({ c, f, last }) => (
            <li key={c.id}>
              <Link href={`/messages/${c.id}`} className="flex items-center gap-3 pl-4 active:bg-charcoal/5">
                <div className="relative">
                  {c.unread > 0 && <span className="absolute -left-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-forest" aria-label="Unread" />}
                  <Avatar fellow={f!} size={52} />
                </div>
                <div className="hairline min-w-0 flex-1 py-3 pr-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-headline">{f!.displayName}</span>
                    <span className="shrink-0 text-subhead text-charcoal-60">{relTime(last.at)}</span>
                  </div>
                  <p className={`line-clamp-2 text-subhead ${c.unread ? "text-charcoal" : "text-charcoal-60"}`}>
                    {last.from === "system" ? `📅 ${last.text}` : last.from === "me" ? `You: ${last.text}` : last.text}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={<MessageCircle className="h-7 w-7" />} title="No messages yet" text="Say hello to a Fellow before you book. Every conversation stays inside Fellowsheap."
          action={<Link href="/discover"><Button variant="tinted" className="h-10 text-subhead">Find a Fellow</Button></Link>} />
      )}
    </>
  );
}
