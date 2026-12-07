"use client";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ArrowUp, ChevronLeft, MoreHorizontal, AlertTriangle, Ban, Flag, UserRound } from "@/components/hi";
import { useApp } from "@/lib/store";
import { screenMessage } from "@/lib/format";
import type { Person } from "@/lib/types";
import { Avatar, Button, Sheet, Group, Row } from "@/components/ui";
import { ReportSheet } from "@/components/report-sheet";

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Suspense><Chat id={id} /></Suspense>;
}

function Chat({ id }: { id: string }) {
  const search = useSearchParams();
  const router = useRouter();
  const { threads, campaigns, sendMessage, openThread, respondThread, setBlocked, blocked, showToast, signedIn, loading } = useApp();
  const toId = search.get("to");
  const toName = search.get("name");
  const thread = id === "new" ? threads.find((t) => t.peer.id === toId) : threads.find((t) => t.id === id);
  const fromCampaign = toId ? campaigns.find((c) => c.student.id === toId)?.student : undefined;
  const peer: Person | undefined = thread?.peer ?? (toId ? fromCampaign ?? { id: toId, name: toName || "Fellowsheap member", username: null, avatarUrl: null, verified: false } : undefined);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sheet, setSheet] = useState<null | "menu" | "report">(null);
  const endRef = useRef<HTMLDivElement>(null);
  const warning = useMemo(() => screenMessage(text), [text]);
  const isBlocked = peer ? blocked.includes(peer.id) : false;

  useEffect(() => { if (thread && (!thread.loaded || thread.unread)) openThread(thread.id); }, [thread?.id, thread?.loaded, thread?.unread, openThread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [thread?.messages.length]);
  useEffect(() => { if (id === "new" && thread) router.replace(`/messages/${thread.id}`); }, [id, thread, router]);
  useEffect(() => { if (!signedIn) router.replace("/sign-in"); }, [signedIn, router]);

  if (!peer) return loading ? null : (
    <div className="px-8 pt-24 text-center text-subhead text-charcoal-60">This conversation isn&apos;t available. <Link className="text-forest underline" href="/messages">Back to messages</Link></div>
  );
  const first = peer.name.split(" ")[0];
  const incomingRequest = thread?.status === "request" && !thread.requestedByMe;
  const declined = thread?.status === "declined";
  const profileHref = `/u/${peer.username ?? peer.id}`;

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setText("");
    const tid = await sendMessage(peer.id, t);
    setSending(false);
    if (!tid) setText(t);
    else if (id === "new") router.replace(`/messages/${tid}`);
  };

  let lastDay = "";
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-cream pt-[var(--safe-top)]">
        <div className="flex h-[62px] items-center justify-between px-2">
          <button onClick={() => router.push("/messages")} className="grid h-[46px] w-[46px] place-items-center text-forest" aria-label="Back to messages"><ChevronLeft className="h-6 w-6" /></button>
          <Link href={profileHref} className="flex flex-col items-center">
            <Avatar person={peer} size={32} />
            <span className="mt-0.5 text-caption font-medium">{peer.name}</span>
          </Link>
          <button onClick={() => setSheet("menu")} aria-label="Conversation options" className="grid h-[46px] w-[46px] place-items-center text-forest"><MoreHorizontal className="h-6 w-6" /></button>
        </div>
      </header>

      <div className="flex-1 space-y-1 px-3 pb-4 pt-3">
        {thread && !thread.loaded && <p className="pt-10 text-center text-footnote text-charcoal-60">Loading…</p>}
        {(!thread || (thread.loaded && !thread.messages.length)) && (
          <div className="flex flex-col items-center px-8 pt-12 text-center">
            <Avatar person={peer} size={80} />
            <h2 className="mt-3 text-title3 font-semibold">Message {first}</h2>
            <p className="mt-1 text-subhead text-charcoal-60">Your first message arrives as a request. {first} can accept, ignore or decline it, and never has to reply.</p>
          </div>
        )}
        {thread?.messages.map((m, i) => {
          const day = new Date(m.at).toDateString();
          const showDay = day !== lastDay;
          lastDay = day;
          const prev = thread.messages[i - 1];
          const next = thread.messages[i + 1];
          const tail = !next || next.fromMe !== m.fromMe;
          const grouped = prev && prev.fromMe === m.fromMe && !showDay;
          return (
            <div key={m.id}>
              {showDay && (
                <div className="py-3 text-center text-caption font-medium text-charcoal-60">
                  {new Date(m.at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} {new Date(m.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </div>
              )}
              <div className={clsx("flex flex-col", m.fromMe ? "items-end" : "items-start", !grouped && "mt-2")}>
                <div className={clsx("max-w-[76%] whitespace-pre-wrap break-words px-3.5 py-2 text-body",
                  m.fromMe ? "border border-forest text-forest" : "border border-line text-charcoal",
                  m.id.startsWith("tmp-") && "opacity-60",
                  "rounded-[20px]", tail && (m.fromMe ? "rounded-br-[6px]" : "rounded-bl-[6px]"))}>
                  {m.text}
                </div>
                {m.flagged && !m.fromMe && (
                  <p className="mt-1 flex max-w-[76%] items-center gap-1 text-caption text-charcoal-60"><AlertTriangle className="h-4 w-4 shrink-0" />Be careful: this message mentions outside payments or contact info.</p>
                )}
              </div>
            </div>
          );
        })}
        {isBlocked && <p className="py-4 text-center text-footnote text-charcoal-60">You blocked {first}. They can&apos;t message you.</p>}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 z-30 border-t border-line bg-cream px-3 pb-[calc(8px+var(--safe-bottom))] pt-2">
        {incomingRequest && !isBlocked ? (
          <div className="pb-1">
            <p className="mb-2.5 text-center text-subhead text-charcoal-60">{first} wants to message you. You don&apos;t have to reply.</p>
            <div className="flex gap-2">
              <Button variant="tinted" className="flex-1" onClick={() => { respondThread(thread!.id, false); router.push("/messages"); }}>Decline</Button>
              <Button className="flex-1" onClick={() => respondThread(thread!.id, true)}>Accept</Button>
            </div>
          </div>
        ) : declined ? (
          <p className="py-3 text-center text-subhead text-charcoal-60">{first} isn&apos;t accepting messages from you.</p>
        ) : isBlocked ? (
          <button onClick={() => { setBlocked(peer.id, false); showToast("Unblocked"); }} className="w-full py-3 text-body text-forest">Unblock {first}</button>
        ) : (
          <>
            {warning && (
              <div className="mb-2 flex items-start gap-2 rounded-[20px] border border-forest p-4 text-footnote" role="alert">
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" /> {warning}
              </div>
            )}
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <div className="flex min-h-[46px] flex-1 items-center rounded-[23px] border border-line px-3.5">
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Message" maxLength={4000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  className="max-h-28 w-full resize-none bg-transparent py-[11px] text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Message" />
              </div>
              <button type="submit" disabled={!text.trim() || sending} aria-label="Send"
                className="grid h-[46px] w-[46px] place-items-center rounded-full bg-forest text-cream transition-opacity disabled:opacity-30">
                <ArrowUp className="h-6 w-6" />
              </button>
            </form>
          </>
        )}
      </div>

      <Sheet open={sheet === "menu"} onClose={() => setSheet(null)} detent="medium">
        <Group>
          <Row icon={<UserRound className="h-6 w-6" />} label="View profile" href={profileHref} />
          <Row icon={<Flag className="h-6 w-6" />} label={`Report ${first}`} onClick={() => setSheet("report")} />
          <Row icon={<Ban className="h-6 w-6" />} label={isBlocked ? `Unblock ${first}` : `Block ${first}`}
            onClick={() => { setBlocked(peer.id, !isBlocked); setSheet(null); showToast(isBlocked ? "Unblocked" : `${first} blocked`); }} />
        </Group>
      </Sheet>
      <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} name={first} subjectId={peer.id} />
    </div>
  );
}
