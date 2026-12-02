"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { DEMO_FELLOWS } from "./demo-data";
import { downscale, errText, getSupabase, hashTone, rowToFellow, supabaseConfigured, type ListingRow } from "./supabase";
import type { ActivityId, Booking, BookingStatus, Conversation, Fellow, Me, MeetingType, Message, Peer, Role } from "./types";

/*
 * One store, two backends.
 *  - live: Supabase is configured. Data comes from RPCs/RLS tables; writes go to the database.
 *  - demo: no keys. Everything runs on sample data and persists in localStorage.
 */
export const LIVE = supabaseConfigured;

const uid = () => Math.random().toString(36).slice(2, 10);
const daysAt = (days: number, hour: number, min = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, min, 0, 0); return d.toISOString(); };
const peerOf = (f: Fellow): Peer => ({ id: f.id, name: f.displayName, photoUrl: f.photoUrl, tone: f.tone });

const GUEST: Me = { id: "", name: "", email: "", city: "Orlando, FL", verified: false, membership: null, isFellow: false, fellowHidden: false, isAdmin: false };

interface Data {
  me: Me;
  saved: string[];
  blocked: string[];
  bookings: Booking[];
  conversations: Conversation[];
  listing: Fellow | null;
}

const demoData = (): Data => {
  const rosa = DEMO_FELLOWS.find((f) => f.id === "rosa-g")!;
  return {
    me: { ...GUEST, id: "me", name: "Leo" },
    saved: ["maya-t"],
    blocked: [],
    listing: null,
    bookings: [{
      id: "b-past", role: "member", peer: peerOf(rosa), fellowId: "rosa-g", meeting: "in_person", date: daysAt(-9, 9), hours: 2,
      activity: "shopping", note: "Winter Park Farmers' Market and coffee after.", location: "Winter Park Farmers' Market",
      rate: 20, total: 40, status: "completed", reviewed: false, createdAt: daysAt(-12, 19, 14),
    }],
    conversations: [{
      id: "c-rosa", role: "member", peer: peerOf(rosa), unread: 1, loaded: true,
      messages: [
        { id: uid(), from: "system", text: "Booking confirmed", at: daysAt(-11, 10, 2), bookingId: "b-past" },
        { id: uid(), from: "them", text: "Looking forward to Saturday! I'll be by the flower stalls at 9.", at: daysAt(-10, 18, 41) },
        { id: uid(), from: "me", text: "Perfect, see you there.", at: daysAt(-10, 18, 47) },
        { id: uid(), from: "them", text: "So lovely meeting you. If you'd like to leave a review, it helps new Fellows find me.", at: daysAt(-9, 13, 20) },
      ],
    }],
  };
};

const emptyData = (): Data => ({ me: GUEST, saved: [], blocked: [], bookings: [], conversations: [], listing: null });

export interface BookingInput { fellowId: string; meeting: MeetingType; date: string; hours: number; activity: ActivityId; note: string; location?: string }

interface Store extends Data {
  mode: "demo" | "live";
  fellows: Fellow[];
  session: Session | null;
  signedIn: boolean;
  hydrated: boolean;
  loading: boolean;
  onboarded: boolean;
  toast: string | null;
  showToast: (t: string) => void;
  fellow: (id: string) => Fellow | undefined;
  /** In live mode, sends signed-out users to sign in. Returns true when the action may proceed. */
  requireAccount: () => boolean;
  refresh: () => Promise<void>;
  toggleSave: (id: string) => Promise<void>;
  subscribe: (plan: "monthly" | "annual") => Promise<boolean>;
  cancelMembership: () => Promise<void>;
  requestBooking: (b: BookingInput) => Promise<Booking | null>;
  cancelBooking: (id: string) => Promise<void>;
  respondBooking: (id: string, accept: boolean) => Promise<void>;
  completeBooking: (id: string) => Promise<void>;
  sendMessage: (peerId: string, text: string) => Promise<string | null>;
  openConversation: (convId: string) => Promise<void>;
  leaveReview: (bookingId: string, rating: number, text: string) => Promise<void>;
  setBlocked: (peerId: string, blocked: boolean) => Promise<void>;
  report: (subjectId: string, reason: string) => Promise<void>;
  updateMe: (patch: Partial<Pick<Me, "name" | "city">>) => Promise<void>;
  verify: () => Promise<boolean>;
  saveListing: (l: Fellow) => Promise<boolean>;
  setListingHidden: (hidden: boolean) => Promise<void>;
  uploadPhoto: (file: File) => Promise<string | null>;
  finishOnboarding: () => void;
  signOut: () => Promise<void>;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);
const DEMO_KEY = "fellowsheap:v2";
const ONBOARD_KEY = "fellowsheap:onboarded";

/* ───────── Row mappers (live) ───────── */
interface BookingRow { id: string; role: Role; peer_id: string; peer_name: string; peer_photo: string | null; meeting_type: MeetingType; starts_at: string; hours: number; activity: ActivityId; note: string; location: string | null; hourly_rate: string | number; total: string | number; status: BookingStatus; reviewed: boolean; created_at: string }
interface ConvRow { id: string; role: Role; peer_id: string; peer_name: string; peer_photo: string | null; unread: number; last_at: string | null; last_body: string | null; last_sender: Message["from"] | null }
interface MsgRow { id: string; sender_id: string | null; body: string; booking_id: string | null; created_at: string; conversation_id: string }

const mapBooking = (r: BookingRow): Booking => ({
  id: r.id, role: r.role, peer: { id: r.peer_id, name: r.peer_name ?? "Member", photoUrl: r.peer_photo, tone: hashTone(r.peer_id) },
  fellowId: r.role === "member" ? r.peer_id : "", meeting: r.meeting_type, date: r.starts_at, hours: r.hours, activity: r.activity,
  note: r.note, location: r.location ?? undefined, rate: Number(r.hourly_rate), total: Number(r.total), status: r.status,
  reviewed: r.reviewed, createdAt: r.created_at,
});
const mapConv = (r: ConvRow, prev?: Conversation): Conversation => ({
  id: r.id, role: r.role, peer: { id: r.peer_id, name: r.peer_name ?? "Member", photoUrl: r.peer_photo, tone: hashTone(r.peer_id) },
  unread: r.unread, lastAt: r.last_at ?? undefined, lastText: r.last_body ?? undefined, lastFrom: r.last_sender ?? undefined,
  messages: prev?.messages ?? [], loaded: prev?.loaded ?? false,
});
const mapMsg = (r: MsgRow, me: string): Message => ({
  id: r.id, from: r.sender_id === null ? "system" : r.sender_id === me ? "me" : "them", text: r.body, at: r.created_at, bookingId: r.booking_id ?? undefined,
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<Data>(LIVE ? emptyData : demoData);
  const [fellows, setFellows] = useState<Fellow[]>(LIVE ? [] : DEMO_FELLOWS);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(LIVE);
  const [onboarded, setOnboarded] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dataRef = useRef(data);
  dataRef.current = data;

  const showToast = useCallback((t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);
  const fail = useCallback((e: unknown) => { showToast(errText(e)); }, [showToast]);

  /* ───────── Demo persistence ───────── */
  useEffect(() => {
    try {
      setOnboarded(localStorage.getItem(ONBOARD_KEY) === "1");
      if (!LIVE) {
        const raw = localStorage.getItem(DEMO_KEY);
        if (raw) setData({ ...demoData(), ...JSON.parse(raw) });
      }
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated || LIVE) return;
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(data)); } catch {}
  }, [data, hydrated]);

  /* ───────── Live loading ───────── */
  const loadDirectory = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const { data: rows, error } = await sb.rpc("fellow_directory");
    if (!error && rows) setFellows((rows as ListingRow[]).map(rowToFellow));
  }, []);

  const loadAccount = useCallback(async (s: Session | null) => {
    const sb = getSupabase();
    if (!sb) return;
    if (!s) { setData(emptyData()); return; }
    const [acct, bk, cv] = await Promise.all([sb.rpc("my_account"), sb.rpc("my_bookings"), sb.rpc("my_conversations")]);
    const a = acct.data as null | {
      id: string; first_name: string; last_initial: string; city: string | null; state: string | null; verified: boolean; is_admin: boolean;
      membership: null | { plan: "monthly" | "annual"; since: string; renews: string };
      listing: (ListingRow & { hidden: boolean; approved: boolean }) | null; saved: string[]; blocked: string[];
    };
    if (!a) { setData({ ...emptyData(), me: { ...GUEST, id: s.user.id, email: s.user.email ?? "" } }); return; }
    const name = [a.first_name, a.last_initial].filter(Boolean).join(" ");
    const listing = a.listing ? { ...rowToFellow(a.listing), displayName: a.last_initial ? `${a.first_name} ${a.last_initial}.` : a.first_name, city: a.city ?? "Online", state: a.state ?? "", verified: a.verified } : null;
    setData((prev) => ({
      me: {
        id: a.id, name: name || (s.user.email ?? "").split("@")[0], email: s.user.email ?? "",
        city: [a.city, a.state].filter(Boolean).join(", ") || "Orlando, FL", verified: a.verified, membership: a.membership,
        isFellow: Boolean(a.listing), fellowHidden: Boolean(a.listing?.hidden), isAdmin: a.is_admin,
      },
      saved: a.saved ?? [], blocked: a.blocked ?? [], listing,
      bookings: ((bk.data ?? []) as BookingRow[]).map(mapBooking),
      conversations: ((cv.data ?? []) as ConvRow[]).map((r) => mapConv(r, prev.conversations.find((c) => c.id === r.id))),
    }));
  }, []);

  const refresh = useCallback(async () => {
    if (!LIVE) return;
    const sb = getSupabase()!;
    const { data: s } = await sb.auth.getSession();
    await Promise.all([loadDirectory(), loadAccount(s.session)]);
  }, [loadAccount, loadDirectory]);

  useEffect(() => {
    if (!LIVE) return;
    const sb = getSupabase()!;
    let first = true;
    sb.auth.getSession().then(async ({ data: s }) => {
      setSession(s.session);
      await Promise.all([loadDirectory(), loadAccount(s.session)]);
      setLoading(false);
      first = false;
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (!first && (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED")) {
        loadAccount(s); loadDirectory();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadAccount, loadDirectory]);

  // Realtime: new messages in any of my conversations
  const userId = session?.user.id;
  useEffect(() => {
    if (!LIVE || !userId) return;
    const sb = getSupabase()!;
    const ch = sb.channel(`messages:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const r = payload.new as MsgRow;
        const known = dataRef.current.conversations.find((c) => c.id === r.conversation_id);
        if (!known) { loadAccount(session); return; }
        const m = mapMsg(r, userId);
        setData((d) => ({
          ...d,
          conversations: d.conversations.map((c) => c.id !== r.conversation_id ? c : {
            ...c,
            messages: c.loaded && !c.messages.some((x) => x.id === m.id) ? [...c.messages.filter((x) => !x.id.startsWith("tmp-")), m] : c.messages,
            unread: m.from === "them" ? c.unread + 1 : c.unread, lastAt: m.at, lastText: m.text, lastFrom: m.from,
          }).sort((a, b) => +new Date(b.lastAt ?? 0) - +new Date(a.lastAt ?? 0)),
        }));
        // Booking cards mean a booking changed: refresh bookings.
        if (r.booking_id) sb.rpc("my_bookings").then(({ data: bk }) => bk && setData((d) => ({ ...d, bookings: (bk as BookingRow[]).map(mapBooking) })));
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [userId, session, loadAccount]);

  /* ───────── Helpers ───────── */
  const fellow = useCallback((id: string) => {
    if (id === "me" || (data.listing && id === data.me.id)) return data.listing ?? fellows.find((f) => f.id === id);
    return fellows.find((f) => f.id === id);
  }, [fellows, data.listing, data.me.id]);

  const signedIn = LIVE ? Boolean(session) : true;
  const requireAccount = useCallback(() => {
    if (signedIn) return true;
    showToast("Sign in to continue");
    router.push("/sign-in");
    return false;
  }, [signedIn, router, showToast]);

  const sb = getSupabase();
  const set = setData;

  /* ───────── Actions ───────── */
  const store: Store = useMemo(() => ({
    ...data, mode: LIVE ? "live" : "demo", fellows, session, signedIn, hydrated, loading, onboarded, toast, showToast, fellow, requireAccount, refresh,

    toggleSave: async (id) => {
      if (!requireAccount()) return;
      const on = !data.saved.includes(id);
      if (LIVE && on && !data.me.membership) { showToast("Saving Fellows comes with membership"); router.push("/profile/membership"); return; }
      set((d) => ({ ...d, saved: on ? [id, ...d.saved] : d.saved.filter((x) => x !== id) }));
      showToast(on ? "Saved" : "Removed from Saved");
      if (!LIVE) return;
      const { error } = on
        ? await sb!.from("saved_fellows").insert({ member_id: data.me.id, fellow_id: id })
        : await sb!.from("saved_fellows").delete().match({ member_id: data.me.id, fellow_id: id });
      if (error) { fail(error); set((d) => ({ ...d, saved: on ? d.saved.filter((x) => x !== id) : [id, ...d.saved] })); }
    },

    subscribe: async (plan) => {
      if (!requireAccount()) return false;
      if (LIVE) {
        const { error } = await sb!.rpc("start_test_membership", { p_plan: plan });
        if (error) { fail(error); return false; }
        await loadAccount(session);
        return true;
      }
      const now = new Date(); const renews = new Date(now);
      plan === "monthly" ? renews.setMonth(now.getMonth() + 1) : renews.setFullYear(now.getFullYear() + 1);
      set((d) => ({ ...d, me: { ...d.me, membership: { plan, since: now.toISOString(), renews: renews.toISOString() } } }));
      return true;
    },
    cancelMembership: async () => {
      if (LIVE) { const { error } = await sb!.rpc("cancel_test_membership"); if (error) return fail(error); return loadAccount(session); }
      set((d) => ({ ...d, me: { ...d.me, membership: null } }));
    },

    requestBooking: async (b) => {
      if (!requireAccount()) return null;
      const f = fellows.find((x) => x.id === b.fellowId)!;
      const rate = b.meeting === "in_person" ? f.rateInPerson : f.rateOnline;
      if (LIVE) {
        const { data: row, error } = await sb!.from("bookings").insert({
          member_id: data.me.id, fellow_id: b.fellowId, meeting_type: b.meeting, starts_at: b.date, hours: b.hours,
          activity: b.activity, note: b.note, location: b.location ?? null,
        }).select("id, hourly_rate, total, created_at").single();
        if (error) { fail(error); return null; }
        const booking: Booking = { ...b, id: row.id, role: "member", peer: peerOf(f), rate: Number(row.hourly_rate), total: Number(row.total), status: "requested", createdAt: row.created_at };
        set((d) => ({ ...d, bookings: [booking, ...d.bookings] }));
        loadAccount(session);
        return booking;
      }
      const booking: Booking = { ...b, id: uid(), role: "member", peer: peerOf(f), rate, total: rate * b.hours, status: "requested", createdAt: new Date().toISOString() };
      set((d) => {
        const conv = d.conversations.find((c) => c.peer.id === b.fellowId);
        const sys: Message = { id: uid(), from: "system", text: "Booking requested", at: booking.createdAt, bookingId: booking.id };
        const conversations = conv
          ? d.conversations.map((c) => c.id === conv.id ? { ...c, messages: [...c.messages, sys], lastAt: sys.at, lastText: sys.text, lastFrom: sys.from } : c)
          : [{ id: uid(), role: "member" as const, peer: peerOf(f), unread: 0, loaded: true, messages: [sys], lastAt: sys.at, lastText: sys.text, lastFrom: sys.from }, ...d.conversations];
        return { ...d, bookings: [booking, ...d.bookings], conversations };
      });
      // Demo: the Fellow accepts shortly after
      setTimeout(() => {
        const now = new Date().toISOString();
        set((d) => ({
          ...d,
          bookings: d.bookings.map((x) => x.id === booking.id && x.status === "requested" ? { ...x, status: "confirmed" } : x),
          conversations: d.conversations.map((c) => c.peer.id === b.fellowId ? {
            ...c, unread: c.unread + 1, lastAt: now, lastText: "Accepted! Looking forward to it.", lastFrom: "them",
            messages: [...c.messages,
              { id: uid(), from: "system", text: "Booking confirmed", at: now, bookingId: booking.id },
              { id: uid(), from: "them", text: "Accepted! Looking forward to it. Message me here if anything changes.", at: now }],
          } : c),
        }));
      }, 6000);
      return booking;
    },

    cancelBooking: async (id) => {
      if (LIVE) { const { error } = await sb!.rpc("cancel_booking", { p_booking: id }); if (error) return fail(error); }
      set((d) => ({ ...d, bookings: d.bookings.map((b) => b.id === id ? { ...b, status: "cancelled" } : b) }));
      showToast("Booking cancelled");
    },
    respondBooking: async (id, accept) => {
      if (LIVE) { const { error } = await sb!.rpc("respond_booking", { p_booking: id, p_accept: accept }); if (error) return fail(error); }
      set((d) => ({ ...d, bookings: d.bookings.map((b) => b.id === id ? { ...b, status: accept ? "confirmed" : "declined" } : b) }));
      showToast(accept ? "Booking accepted" : "Request declined");
    },
    completeBooking: async (id) => {
      if (LIVE) { const { error } = await sb!.rpc("complete_booking", { p_booking: id }); if (error) return fail(error); }
      set((d) => ({ ...d, bookings: d.bookings.map((b) => b.id === id ? { ...b, status: "completed" } : b) }));
      showToast("Marked as completed");
    },

    sendMessage: async (peerId, text) => {
      if (!requireAccount()) return null;
      const existing = data.conversations.find((c) => c.peer.id === peerId);
      const now = new Date().toISOString();
      if (LIVE) {
        const tmp: Message = { id: `tmp-${uid()}`, from: "me", text, at: now };
        if (existing) set((d) => ({ ...d, conversations: d.conversations.map((c) => c.id === existing.id ? { ...c, messages: [...c.messages, tmp], lastAt: now, lastText: text, lastFrom: "me" } : c) }));
        const { error } = await sb!.rpc("send_message", { p_peer: peerId, p_body: text });
        if (error) {
          fail(error);
          if (existing) set((d) => ({ ...d, conversations: d.conversations.map((c) => c.id === existing.id ? { ...c, messages: c.messages.filter((m) => m.id !== tmp.id) } : c) }));
          return null;
        }
        if (existing) return existing.id;
        const { data: cv } = await sb!.rpc("my_conversations");
        const rows = (cv ?? []) as ConvRow[];
        set((d) => ({ ...d, conversations: rows.map((r) => mapConv(r, d.conversations.find((c) => c.id === r.id))) }));
        return rows.find((r) => r.peer_id === peerId)?.id ?? null;
      }
      const msg: Message = { id: uid(), from: "me", text, at: now };
      const f = fellows.find((x) => x.id === peerId);
      const convId = existing?.id ?? uid();
      set((d) => existing
        ? { ...d, conversations: d.conversations.map((c) => c.id === existing.id ? { ...c, messages: [...c.messages, msg], lastAt: now, lastText: text, lastFrom: "me" } : c) }
        : { ...d, conversations: [{ id: convId, role: "member", peer: f ? peerOf(f) : { id: peerId, name: "Fellow", tone: 0 }, unread: 0, loaded: true, messages: [msg], lastAt: now, lastText: text, lastFrom: "me" }, ...d.conversations] });
      return convId;
    },

    openConversation: async (convId) => {
      const c = data.conversations.find((x) => x.id === convId);
      if (!c) return;
      if (!LIVE) { if (c.unread) set((d) => ({ ...d, conversations: d.conversations.map((x) => x.id === convId ? { ...x, unread: 0 } : x) })); return; }
      const { data: rows, error } = await sb!.from("messages").select("id, sender_id, body, booking_id, created_at, conversation_id")
        .eq("conversation_id", convId).order("created_at").limit(500);
      if (error) return fail(error);
      set((d) => ({ ...d, conversations: d.conversations.map((x) => x.id === convId ? { ...x, loaded: true, unread: 0, messages: (rows as MsgRow[]).map((r) => mapMsg(r, d.me.id)) } : x) }));
      if (c.unread) sb!.rpc("mark_read", { p_conversation: convId });
    },

    leaveReview: async (bookingId, rating, text) => {
      if (LIVE) {
        const { error } = await sb!.from("reviews").insert({ booking_id: bookingId, author_id: data.me.id, rating, body: text });
        if (error) return fail(error);
      }
      set((d) => ({ ...d, bookings: d.bookings.map((b) => b.id === bookingId ? { ...b, reviewed: true } : b) }));
      showToast("Review posted");
    },

    setBlocked: async (peerId, blocked) => {
      if (LIVE) {
        const { error } = blocked
          ? await sb!.from("blocks").insert({ blocker_id: data.me.id, blocked_id: peerId })
          : await sb!.from("blocks").delete().match({ blocker_id: data.me.id, blocked_id: peerId });
        if (error) return fail(error);
        loadDirectory();
      }
      set((d) => ({ ...d, blocked: blocked ? [...d.blocked, peerId] : d.blocked.filter((x) => x !== peerId) }));
    },

    report: async (subjectId, reason) => {
      if (LIVE && !requireAccount()) return;
      if (LIVE) { const { error } = await sb!.from("reports").insert({ reporter_id: data.me.id, subject_id: subjectId, reason }); if (error) return fail(error); }
      showToast("Report sent. Thank you.");
    },

    updateMe: async (patch) => {
      if (LIVE) {
        const upd: Record<string, string> = {};
        if (patch.name !== undefined) {
          const [first, ...rest] = patch.name.trim().split(/\s+/);
          upd.first_name = first ?? ""; upd.last_initial = (rest.join(" ")[0] ?? "").toUpperCase();
        }
        if (patch.city !== undefined) { const [c, s] = patch.city.split(",").map((x) => x.trim()); upd.city = c ?? ""; upd.state = s ?? ""; }
        const { error } = await sb!.from("profiles").update(upd).eq("id", data.me.id);
        if (error) return fail(error);
        await loadAccount(session);
        return;
      }
      set((d) => ({ ...d, me: { ...d.me, ...patch } }));
    },

    verify: async () => {
      if (LIVE) { const { error } = await sb!.rpc("complete_test_verification"); if (error) { fail(error); return false; } await loadAccount(session); return true; }
      set((d) => ({ ...d, me: { ...d.me, verified: true } }));
      return true;
    },

    saveListing: async (l) => {
      if (!requireAccount()) return false;
      if (LIVE) {
        const { error } = await sb!.rpc("upsert_my_listing", { p: {
          about: l.about, photo_url: l.photoUrl ?? null, gallery: l.gallery ?? [], languages: l.languages, interests: l.interests,
          activities: l.activities, meeting_types: l.meeting,
          rate_in_person: l.meeting.includes("in_person") ? l.rateInPerson : null,
          rate_online: l.meeting.some((m) => m !== "in_person") ? l.rateOnline : null,
          min_hours: l.minHours, notice_hours: l.noticeHours, travel_miles: l.travelMiles, boundaries: l.boundaries,
          available_days: l.availability, start_hour: l.hours[0], end_hour: l.hours[1], hidden: data.me.fellowHidden,
        } });
        if (error) { fail(error); return false; }
        await Promise.all([loadAccount(session), loadDirectory()]);
        return true;
      }
      set((d) => ({ ...d, listing: { ...l, id: "me", approved: true }, me: { ...d.me, isFellow: true } }));
      return true;
    },

    setListingHidden: async (hidden) => {
      if (LIVE) { const { error } = await sb!.rpc("set_listing_hidden", { p_hidden: hidden }); if (error) return fail(error); loadDirectory(); }
      set((d) => ({ ...d, me: { ...d.me, fellowHidden: hidden }, listing: d.listing ? { ...d.listing, hidden } : d.listing }));
    },

    uploadPhoto: async (file) => {
      if (!requireAccount()) return null;
      if (!file.type.startsWith("image/")) { showToast("Choose a photo (JPEG, PNG, WebP or HEIC)"); return null; }
      if (LIVE) {
        const blob = await downscale(file);
        const ext = blob.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg").toLowerCase();
        const path = `${data.me.id}/${Date.now()}-${uid()}.${ext}`;
        const { error } = await sb!.storage.from("fellow-photos").upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000" });
        if (error) { fail(error); return null; }
        return sb!.storage.from("fellow-photos").getPublicUrl(path).data.publicUrl;
      }
      // Demo: small data URL so it survives in localStorage
      const blob = await downscale(file, 640, 0.8);
      return await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(blob); });
    },

    finishOnboarding: () => { try { localStorage.setItem(ONBOARD_KEY, "1"); } catch {} setOnboarded(true); },
    signOut: async () => { await sb?.auth.signOut(); setSession(null); setData(emptyData()); },
    resetDemo: () => { setData(demoData()); },
  }), [data, fellows, session, signedIn, hydrated, loading, onboarded, toast, showToast, fellow, requireAccount, refresh, router, sb, set, fail, loadAccount, loadDirectory]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
