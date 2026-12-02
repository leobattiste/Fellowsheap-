"use client";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ArrowUp, ChevronLeft, MoreHorizontal, CalendarDays, AlertTriangle, Video, Phone, Ban, Flag, UserRound } from "lucide-react";
import { useApp } from "@/lib/store";
import { activityName } from "@/lib/demo-data";
import { screenMessage } from "@/lib/format";
import { hashTone } from "@/lib/supabase";
import type { Peer } from "@/lib/types";
import { Avatar, Sheet, Group, Row, money } from "@/components/ui";
import { fmtHour } from "@/components/booking-sheet";
import { ReportSheet } from "@/components/report-sheet";

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Suspense><Chat id={id} /></Suspense>;
}

function Chat({ id }: { id: string }) {
  const search = useSearchParams();
  const router = useRouter();
  const { conversations, fellow, bookings, sendMessage, openConversation, setBlocked, blocked, showToast, me, signedIn, loading } = useApp();
  const newPeer = search.get("fellow");
  const conv = id === "new" ? conversations.find((c) => c.peer.id === newPeer) : conversations.find((c) => c.id === id);
  const target = newPeer ? fellow(newPeer) : undefined;
  const peer: Peer | undefined = conv?.peer ?? (target ? { id: target.id, name: target.displayName, photoUrl: target.photoUrl, tone: target.tone } : undefined);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sheet, setSheet] = useState<null | "menu" | "report">(null);
  const endRef = useRef<HTMLDivElement>(null);
  const warning = useMemo(() => screenMessage(text), [text]);
  const isBlocked = peer ? blocked.includes(peer.id) : false;

  useEffect(() => { if (conv && (!conv.loaded || conv.unread)) openConversation(conv.id); }, [conv?.id, conv?.loaded, conv?.unread, openConversation]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [conv?.messages.length]);
  useEffect(() => { if (id === "new" && conv) router.replace(`/messages/${conv.id}`); }, [id, conv, router]);
  useEffect(() => { if (!signedIn) router.replace("/sign-in"); }, [signedIn, router]);

  if (!peer) return loading ? null : (
    <div className="px-8 pt-24 text-center text-subhead text-charcoal-60">This conversation isn&apos;t available. <Link className="text-forest" href="/messages">Back to messages</Link></div>
  );
  const first = peer.name.split(" ")[0];
  const iAmMember = (conv?.role ?? "member") === "member";
  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setText("");
    const cid = await sendMessage(peer.id, t);
    setSending(false);
    if (!cid) setText(t);
    else if (id === "new") router.replace(`/messages/${cid}`);
  };
  const canStart = Boolean(conv) || Boolean(me.membership);

  let lastDay = "";
  const avatar = { displayName: peer.name, photoUrl: peer.photoUrl, tone: peer.tone ?? hashTone(peer.id) };
  return (
    <div className="flex min-h-full flex-col">
      <header className="material-bar hairline sticky top-0 z-30 pt-[var(--safe-top)]">
        <div className="flex h-[58px] items-center justify-between px-2">
          <button onClick={() => router.push("/messages")} className="flex items-center text-forest" aria-label="Back to messages"><ChevronLeft className="h-7 w-7" strokeWidth={2.2} /></button>
          {iAmMember ? (
            <Link href={`/fellow/${peer.id}`} className="flex flex-col items-center">
              <Avatar fellow={avatar} size={32} />
              <span className="mt-0.5 text-caption font-medium">{peer.name} ›</span>
            </Link>
          ) : (
            <div className="flex flex-col items-center">
              <Avatar fellow={avatar} size={32} />
              <span className="mt-0.5 text-caption font-medium">{peer.name} · Member</span>
            </div>
          )}
          <button onClick={() => setSheet("menu")} aria-label="Conversation options" className="grid h-9 w-9 place-items-center text-forest"><MoreHorizontal className="h-6 w-6" /></button>
        </div>
      </header>

      <div className="flex-1 space-y-1 px-3 pb-4 pt-3">
        {conv && !conv.loaded && <p className="pt-10 text-center text-footnote text-charcoal-60">Loading…</p>}
        {(!conv || (conv.loaded && !conv.messages.length)) && (
          <div className="flex flex-col items-center px-8 pt-12 text-center">
            <Avatar fellow={avatar} size={80} />
            <h2 className="mt-3 text-title3 font-semibold">Say hi to {first}</h2>
            <p className="mt-1 text-subhead text-charcoal-60">Share what you&apos;d like to do and when. Messages stay inside Fellowsheap.</p>
          </div>
        )}
        {conv?.messages.map((m, i) => {
          const day = new Date(m.at).toDateString();
          const showDay = day !== lastDay;
          lastDay = day;
          const prev = conv.messages[i - 1];
          const next = conv.messages[i + 1];
          const tail = !next || next.from !== m.from;
          const grouped = prev && prev.from === m.from && !showDay;
          const b = m.bookingId ? bookings.find((x) => x.id === m.bookingId) : null;
          return (
            <div key={m.id}>
              {showDay && (
                <div className="py-3 text-center text-caption font-medium text-charcoal-60">
                  {new Date(m.at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} {new Date(m.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </div>
              )}
              {m.from === "system" ? (
                b ? (
                  <Link href="/bookings" className="mx-auto my-2 block w-[80%] overflow-hidden rounded-[18px] bg-white shadow-[inset_0_0_0_.5px_rgba(36,36,36,.12)]">
                    <div className="flex items-center gap-2 bg-forest px-3.5 py-2 text-footnote font-semibold text-cream">
                      <CalendarDays className="h-4 w-4" /> {m.text}
                    </div>
                    <div className="px-3.5 py-2.5">
                      <div className="text-headline">{activityName(b.activity)}</div>
                      <div className="text-footnote text-charcoal-60">
                        {new Date(b.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {fmtHour(new Date(b.date).getHours())} · {b.hours} hr · {money(b.total)}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-footnote text-charcoal-60">
                        {b.meeting === "video" ? <Video className="h-3.5 w-3.5" /> : b.meeting === "voice" ? <Phone className="h-3.5 w-3.5" /> : null}
                        {b.location ?? (b.meeting === "video" ? "Video call" : "Voice call")}
                      </div>
                    </div>
                  </Link>
                ) : <p className="py-2 text-center text-caption text-charcoal-60">{m.text}</p>
              ) : (
                <div className={clsx("flex", m.from === "me" ? "justify-end" : "justify-start", !grouped && "mt-2")}>
                  <div className={clsx("max-w-[76%] whitespace-pre-wrap break-words px-3.5 py-2 text-body",
                    m.from === "me" ? "bg-forest text-cream" : "bg-white text-charcoal shadow-[inset_0_0_0_.5px_rgba(36,36,36,.08)]",
                    m.id.startsWith("tmp-") && "opacity-60",
                    "rounded-[20px]", tail && (m.from === "me" ? "rounded-br-[6px]" : "rounded-bl-[6px]"))}>
                    {m.text}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {isBlocked && <p className="py-4 text-center text-footnote text-charcoal-60">You blocked {first}. They can&apos;t message or book you.</p>}
        <div ref={endRef} />
      </div>

      <div className="material-bar hairline-top sticky bottom-0 z-30 px-3 pb-[calc(8px+var(--safe-bottom))] pt-2">
        {warning && (
          <div className="mb-2 flex items-start gap-2 rounded-[12px] bg-clay/20 px-3 py-2 text-footnote text-[#7A4B2C]" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {warning}
          </div>
        )}
        {!canStart ? (
          <Link href="/profile/membership" className="block rounded-[14px] bg-forest/10 py-3 text-center text-subhead font-semibold text-forest">Join to message {first}</Link>
        ) : isBlocked ? (
          <button onClick={() => { setBlocked(peer.id, false); showToast("Unblocked"); }} className="w-full py-3 text-subhead font-semibold text-forest">Unblock {first}</button>
        ) : (
          <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <div className="flex min-h-[36px] flex-1 items-center rounded-[18px] bg-white px-3.5 shadow-[inset_0_0_0_.5px_rgba(36,36,36,.2)]">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Message" maxLength={4000}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                className="max-h-28 w-full resize-none bg-transparent py-[7px] text-body placeholder:text-charcoal/40 focus:outline-none" aria-label="Message" />
            </div>
            <button type="submit" disabled={!text.trim() || sending} aria-label="Send"
              className="mb-[2px] grid h-8 w-8 place-items-center rounded-full bg-forest text-cream transition-opacity disabled:opacity-30">
              <ArrowUp className="h-5 w-5" strokeWidth={2.6} />
            </button>
          </form>
        )}
      </div>

      <Sheet open={sheet === "menu"} onClose={() => setSheet(null)} detent="medium">
        <Group>
          {iAmMember && <Row icon={<UserRound className="h-[17px] w-[17px]" />} label="View profile" href={`/fellow/${peer.id}`} />}
          <Row icon={<CalendarDays className="h-[17px] w-[17px]" />} iconBg="#B9805A" label="Bookings" href={iAmMember ? "/bookings" : "/dashboard"} />
        </Group>
        <Group className="mt-6">
          <Row icon={<Flag className="h-[17px] w-[17px]" />} iconBg="#C2453A" label={`Report ${first}`} destructive onClick={() => setSheet("report")} />
          <Row icon={<Ban className="h-[17px] w-[17px]" />} iconBg="#C2453A" label={isBlocked ? `Unblock ${first}` : `Block ${first}`} destructive
            onClick={() => { setBlocked(peer.id, !isBlocked); setSheet(null); showToast(isBlocked ? "Unblocked" : `${first} blocked`); }} />
        </Group>
      </Sheet>
      <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} name={first} subjectId={peer.id} />
    </div>
  );
}
