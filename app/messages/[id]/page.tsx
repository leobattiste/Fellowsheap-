"use client";
import { Suspense, use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { ArrowUp, MoreHorizontal, AlertTriangle, Ban, Flag, UserRound, ChevronRight } from "@/components/hi";
import { Cover } from "@/components/campaign-card";
import { dollars } from "@/lib/categories";
import { useApp } from "@/lib/store";
import { screenMessage } from "@/lib/format";
import type { Person } from "@/lib/types";
import { Avatar, Button, Sheet, Group, Row } from "@/components/ui";
import { ReportSheet } from "@/components/report-sheet";

const timeOf = (at: string) => new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function dayLabel(at: string) {
  const d = new Date(at), today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, days < 7 ? { weekday: "long" } : { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}) });
}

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
  const peerCampaign = peer ? campaigns.find((c) => c.student.id === peer.id && c.status === "active") : undefined;

  useEffect(() => { if (thread && (!thread.loaded || thread.unread)) openThread(thread.id); }, [thread?.id, thread?.loaded, thread?.unread, openThread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [thread?.messages.length]);
  useEffect(() => { if (id === "new" && thread) router.replace(`/messages/${thread.id}`); }, [id, thread, router]);
  useEffect(() => { if (!loading && !signedIn) router.replace(`/sign-in?next=${encodeURIComponent(`/messages/${id}`)}`); }, [loading, signedIn, router, id]);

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
    <div className="flex min-h-[calc(100dvh-110px)] flex-col lg:min-h-[calc(100dvh-170px)]">
      <div className="flex items-center gap-3 border-b border-line px-4 pb-3">
        <Link href={profileHref} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar person={peer} size={44} />
          <span className="min-w-0">
            <span className="block truncate text-headline font-semibold">{peer.name}</span>
            <span className="block truncate text-footnote text-charcoal-60">{peer.username ? `@${peer.username}` : "View profile"}</span>
          </span>
        </Link>
        <button onClick={() => setSheet("menu")} aria-label="Conversation options" className="grid h-[46px] w-[46px] place-items-center rounded-full border border-line text-forest"><MoreHorizontal className="h-6 w-6" /></button>
      </div>

      {peerCampaign && (
        <Link href={`/campaign/${peerCampaign.id}`} className="mx-4 mt-3 flex items-center gap-3 rounded-[16px] border border-line p-2.5 pr-4">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px]"><Cover campaign={peerCampaign} className="h-full w-full" iconClass="h-5 w-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-subhead font-semibold">{peerCampaign.title}</p>
            <p className="text-footnote text-charcoal-60"><span className="font-semibold text-money">{dollars(peerCampaign.raisedCents)}</span> of {dollars(peerCampaign.goalCents)}</p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-charcoal-60" />
        </Link>
      )}

      <div className="flex-1 space-y-1 px-4 pb-4 pt-3">
        {thread && !thread.loaded && <p className="pt-10 text-center text-footnote text-charcoal-60">Loading…</p>}
        {(!thread || (thread.loaded && !thread.messages.length)) && (
          <div className="pt-6">
            <h2 className="text-title3 font-semibold">Message {first}</h2>
            <p className="mt-1 max-w-[460px] text-subhead text-charcoal-60">Your first message arrives as a request. {first} can accept, ignore or decline it, and never has to reply.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[`Rooting for you, ${first}!`, "Good luck this semester.", "Happy to share advice if it helps."].map((t) => (
                <button key={t} onClick={() => setText(t)} className="pressable rounded-full border border-line px-4 py-2.5 text-subhead text-forest">{t}</button>
              ))}
            </div>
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
                  {dayLabel(m.at)}
                </div>
              )}
              <div className={clsx("flex flex-col", m.fromMe ? "items-end" : "items-start", !grouped && "mt-2")}>
                <div className={clsx("max-w-[78%] whitespace-pre-wrap break-words px-3.5 py-2 text-body lg:max-w-[480px]",
                  m.fromMe ? "border border-forest bg-forest text-cream" : "border border-line text-charcoal",
                  m.id.startsWith("tmp-") && "opacity-60",
                  "rounded-[20px]", tail && (m.fromMe ? "rounded-br-[6px]" : "rounded-bl-[6px]"))}>
                  {m.text}
                </div>
                {tail && <p className="mt-1 px-1 text-caption text-charcoal-60">{m.id.startsWith("tmp-") ? "Sending…" : timeOf(m.at)}</p>}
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
                <textarea value={text} onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${Math.min(e.target.scrollHeight, 112)}px`; }} rows={1} placeholder="Message" maxLength={4000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                  className="max-h-28 w-full resize-none bg-transparent py-[11px] text-body placeholder:text-charcoal/60 focus:outline-none" aria-label="Message" />
              </div>
              <button type="submit" disabled={!text.trim() || sending} aria-label="Send"
                className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-forest bg-forest text-cream transition-colors duration-200 disabled:border-line disabled:bg-cream disabled:text-charcoal-60">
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
