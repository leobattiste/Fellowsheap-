"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { DEMO_FELLOWS } from "./demo-data";
import { fetchFellows, getSupabase, supabaseConfigured } from "./supabase";
import type { ActivityId, Booking, Conversation, Fellow, Me, MeetingType } from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);
const daysAt = (days: number, hour: number, min = 0) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, min, 0, 0); return d.toISOString(); };

interface State {
  me: Me;
  saved: string[];
  bookings: Booking[];
  conversations: Conversation[];
  onboarded: boolean;
  listing: Fellow | null;
}

const initialState = (): State => ({
  onboarded: false,
  listing: null,
  me: {
    id: "me", name: "Leo", email: "", city: "Orlando, FL", verified: false,
    membership: null, isFellow: false, fellowHidden: false,
  },
  saved: ["maya-t"],
  bookings: [
    {
      id: "b-past", fellowId: "rosa-g", meeting: "in_person", date: daysAt(-9, 9), hours: 2,
      activity: "shopping", note: "Winter Park Farmers' Market and coffee after.", location: "Winter Park Farmers' Market",
      rate: 20, total: 40, status: "completed", reviewed: false, createdAt: daysAt(-12, 19, 14),
    },
  ],
  conversations: [
    {
      id: "c-rosa", fellowId: "rosa-g", unread: 1,
      messages: [
        { id: uid(), from: "system", text: "Booking confirmed", at: daysAt(-11, 10, 2), bookingId: "b-past" },
        { id: uid(), from: "them", text: "Looking forward to Saturday! I'll be by the flower stalls at 9.", at: daysAt(-10, 18, 41) },
        { id: uid(), from: "me", text: "Perfect, see you there.", at: daysAt(-10, 18, 47) },
        { id: uid(), from: "them", text: "So lovely meeting you. If you'd like to leave a review, it helps new Fellows find me.", at: daysAt(-9, 13, 20) },
      ],
    },
  ],
});

interface Store extends State {
  fellows: Fellow[];
  source: "demo" | "supabase";
  session: Session | null;
  hydrated: boolean;
  toast: string | null;
  showToast: (t: string) => void;
  fellow: (id: string) => Fellow | undefined;
  toggleSave: (id: string) => void;
  subscribe: (plan: "monthly" | "annual") => void;
  cancelMembership: () => void;
  requestBooking: (b: { fellowId: string; meeting: MeetingType; date: string; hours: number; activity: ActivityId; note: string; location?: string }) => Booking;
  cancelBooking: (id: string) => void;
  sendMessage: (fellowId: string, text: string) => string;
  markRead: (convId: string) => void;
  leaveReview: (bookingId: string, rating: number, text: string) => void;
  setBlocked: (convId: string, blocked: boolean) => void;
  updateMe: (patch: Partial<Me>) => void;
  saveListing: (l: Fellow) => void;
  finishOnboarding: () => void;
  signOut: () => Promise<void>;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);
const KEY = "fellowsheap:v1";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [fellows, setFellows] = useState<Fellow[]>(DEMO_FELLOWS);
  const [source, setSource] = useState<"demo" | "supabase">("demo");
  const [session, setSession] = useState<Session | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Hydrate local state
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initialState(), ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }, [state, hydrated]);

  // Supabase: live directory + auth session
  useEffect(() => {
    if (!supabaseConfigured) return;
    fetchFellows().then((rows) => {
      if (rows && rows.length) { setFellows(rows); setSource("supabase"); }
    });
    const sb = getSupabase()!;
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      setState((s) => ({ ...s, me: { ...s.me, email: session.user.email ?? s.me.email } }));
    }
  }, [session]);

  const showToast = useCallback((t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const fellow = useCallback((id: string) => (id === "me" ? state.listing ?? undefined : fellows.find((f) => f.id === id)), [fellows, state.listing]);

  // Best-effort remote writes when signed in against Supabase
  const remote = useCallback(async (fn: (sb: NonNullable<ReturnType<typeof getSupabase>>, userId: string) => PromiseLike<unknown>) => {
    const sb = getSupabase();
    if (!sb || !session?.user || source !== "supabase") return;
    try { await fn(sb, session.user.id); } catch { /* keep local copy */ }
  }, [session, source]);

  const store: Store = useMemo(() => ({
    ...state, fellows, source, session, hydrated, toast, showToast, fellow,

    toggleSave: (id) => {
      const on = !state.saved.includes(id);
      setState((s) => ({ ...s, saved: on ? [id, ...s.saved] : s.saved.filter((x) => x !== id) }));
      remote((sb, u) => on
        ? sb.from("saved_fellows").insert({ member_id: u, fellow_id: id })
        : sb.from("saved_fellows").delete().match({ member_id: u, fellow_id: id }));
    },

    subscribe: (plan) => {
      const now = new Date();
      const renews = new Date(now);
      plan === "monthly" ? renews.setMonth(now.getMonth() + 1) : renews.setFullYear(now.getFullYear() + 1);
      setState((s) => ({ ...s, me: { ...s.me, membership: { plan, since: now.toISOString(), renews: renews.toISOString() } } }));
    },
    cancelMembership: () => setState((s) => ({ ...s, me: { ...s.me, membership: null } })),

    requestBooking: (b) => {
      const f = fellows.find((x) => x.id === b.fellowId)!;
      const rate = b.meeting === "in_person" ? f.rateInPerson : f.rateOnline;
      const booking: Booking = { ...b, id: uid(), rate, total: rate * b.hours, status: "requested", createdAt: new Date().toISOString() };
      setState((s) => {
        const conv = s.conversations.find((c) => c.fellowId === b.fellowId);
        const sys = { id: uid(), from: "system" as const, text: "Booking requested", at: booking.createdAt, bookingId: booking.id };
        const conversations = conv
          ? s.conversations.map((c) => c.id === conv.id ? { ...c, messages: [...c.messages, sys] } : c)
          : [{ id: uid(), fellowId: b.fellowId, unread: 0, messages: [sys] }, ...s.conversations];
        return { ...s, bookings: [booking, ...s.bookings], conversations };
      });
      remote((sb, u) => sb.from("bookings").insert({
        member_id: u, fellow_id: b.fellowId, meeting_type: b.meeting, starts_at: b.date, hours: b.hours,
        activity: b.activity, note: b.note, location: b.location ?? null, hourly_rate: rate,
      }));
      // Demo: the Fellow accepts shortly after
      if (source === "demo") {
        setTimeout(() => {
          setState((s) => ({
            ...s,
            bookings: s.bookings.map((x) => x.id === booking.id && x.status === "requested" ? { ...x, status: "confirmed" } : x),
            conversations: s.conversations.map((c) => c.fellowId === b.fellowId ? {
              ...c, unread: c.unread + 1,
              messages: [...c.messages,
                { id: uid(), from: "system", text: "Booking confirmed", at: new Date().toISOString(), bookingId: booking.id },
                { id: uid(), from: "them", text: "Accepted! Looking forward to it. Message me here if anything changes.", at: new Date().toISOString() }],
            } : c),
          }));
        }, 6000);
      }
      return booking;
    },

    cancelBooking: (id) => {
      setState((s) => ({ ...s, bookings: s.bookings.map((b) => b.id === id ? { ...b, status: "cancelled" } : b) }));
      remote((sb) => sb.from("bookings").update({ status: "cancelled" }).eq("id", id));
    },

    sendMessage: (fellowId, text) => {
      let convId = state.conversations.find((c) => c.fellowId === fellowId)?.id;
      const msg = { id: uid(), from: "me" as const, text, at: new Date().toISOString() };
      setState((s) => {
        const conv = s.conversations.find((c) => c.fellowId === fellowId);
        if (conv) return { ...s, conversations: s.conversations.map((c) => c.id === conv.id ? { ...c, messages: [...c.messages, msg] } : c) };
        convId = convId ?? uid();
        return { ...s, conversations: [{ id: convId, fellowId, unread: 0, messages: [msg] }, ...s.conversations] };
      });
      remote((sb, u) => sb.rpc("send_message", { p_fellow_id: fellowId, p_body: text, p_sender: u }));
      return convId ?? "";
    },

    markRead: (convId) => setState((s) => ({ ...s, conversations: s.conversations.map((c) => c.id === convId ? { ...c, unread: 0 } : c) })),

    leaveReview: (bookingId, rating, text) => {
      setState((s) => ({ ...s, bookings: s.bookings.map((b) => b.id === bookingId ? { ...b, reviewed: true } : b) }));
      remote((sb, u) => sb.from("reviews").insert({ booking_id: bookingId, author_id: u, rating, body: text }));
    },

    setBlocked: (convId, blocked) => setState((s) => ({ ...s, conversations: s.conversations.map((c) => c.id === convId ? { ...c, blocked } : c) })),

    updateMe: (patch) => setState((s) => ({ ...s, me: { ...s.me, ...patch } })),
    saveListing: (l) => {
      setState((s) => ({ ...s, listing: { ...l, id: "me" }, me: { ...s.me, isFellow: true } }));
      remote((sb, u) => sb.rpc("upsert_my_listing", { p: {
        about: l.about, languages: l.languages, interests: l.interests, activities: l.activities, meeting_types: l.meeting,
        rate_in_person: l.rateInPerson, rate_online: l.rateOnline, min_hours: l.minHours, notice_hours: l.noticeHours,
        travel_miles: l.travelMiles, boundaries: l.boundaries, available_days: l.availability, start_hour: l.hours[0], end_hour: l.hours[1], user_id: u,
      } }));
    },
    finishOnboarding: () => setState((s) => ({ ...s, onboarded: true })),
    signOut: async () => { await getSupabase()?.auth.signOut(); setSession(null); },
    resetDemo: () => { setState({ ...initialState(), onboarded: true }); },
  }), [state, fellows, source, session, hydrated, toast, showToast, fellow, remote]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
