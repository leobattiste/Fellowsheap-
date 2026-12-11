"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { DEMO_CAMPAIGNS, DEMO_THREADS } from "./demo-data";
import { downscale, errText, getSupabase, supabaseConfigured } from "./supabase";
import type { AppNotification, Campaign, CampaignDetail, CampaignInput, CampaignStatus, CategoryId, DonationConfirmation, Me, MyDonation, MySupporter, Message, NotificationPrefs, Reaction, Person, PublicProfile, Thread, ProfileDetails, Degree, AcademicYear, SocialLinks } from "./types";

/*
 * One store, two backends.
 *  - live: Supabase is configured. Reads come from RPCs, writes go to the database and server routes.
 *  - preview: no keys. Fictional sample data that persists in localStorage.
 */
export const LIVE = supabaseConfigured;

const uid = () => Math.random().toString(36).slice(2, 10);

const NO_DETAILS: ProfileDetails = { major: null, degree: null, academicYear: null, gradYear: null, city: null, state: null, career: null, interests: [], languages: [], links: {} };
const toDetails = (r: Row): ProfileDetails => ({
  major: (r.major as string) ?? null, degree: (r.degree as Degree) ?? null, academicYear: (r.academic_year as AcademicYear) ?? null,
  gradYear: (r.grad_year as number) ?? null, city: (r.city as string) ?? null, state: (r.state as string) ?? null,
  career: (r.career as string) ?? null, interests: (r.interests as string[]) ?? [], languages: (r.languages as string[]) ?? [], links: (r.links as SocialLinks) ?? {},
});
/** Keeps only http(s) links, adding https:// when missing. */
export function cleanLinks(l: SocialLinks): SocialLinks {
  const out: SocialLinks = {};
  for (const k of ["linkedin", "website", "portfolio"] as const) {
    let v = (l[k] ?? "").trim();
    if (!v) continue;
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try { const u = new URL(v); if (u.protocol === "http:" || u.protocol === "https:") out[k] = u.toString().slice(0, 200); } catch { /* skip */ }
  }
  return out;
}
const GUEST: Me = {
  ...NO_DETAILS,
  id: "", email: "", name: "", username: null, bio: "", avatarUrl: null, college: null, schoolEmail: null,
  student: false, allowRequests: true, isAdmin: false, payouts: null, pendingCodeEmail: null, testBilling: true,
  prefs: { donations: true, requests: true, follows: true, updates: true }, unreadNotifications: 0,
};

interface Data {
  me: Me;
  saved: string[];
  blocked: string[];
  myCampaigns: Campaign[];
  threads: Thread[];
  following: string[];
  notifications: AppNotification[];
}

const demoData = (): Data => ({
  me: { ...GUEST, id: "me", email: "you@example.com", name: "Leo Battiste", username: "leo", bio: "Orlando. Happy to help students where I can.", unreadNotifications: 2 },
  saved: ["c-laptop"],
  blocked: [],
  myCampaigns: [],
  threads: DEMO_THREADS,
  following: [],
  notifications: [
    { id: "n1", kind: "booking", createdAt: new Date(Date.now() - 864e5).toISOString(), read: false, amountCents: 5000, body: "accepted|Dorm and apartment moving help|", threadId: null, campaignId: null, campaignTitle: null, actor: { id: "u-nancy", name: "Nancy Jose", username: "nancy10", avatarUrl: null, verified: true } },
    { id: "n2", kind: "request", createdAt: new Date(Date.now() - 6 * 36e5).toISOString(), read: false, amountCents: null, body: null, threadId: "t-sam", campaignId: null, campaignTitle: null, actor: { id: "u-sam", name: "Sam Reyes", username: "samreyes", avatarUrl: null, verified: false } },
  ],
});
const emptyData = (): Data => ({ me: GUEST, saved: [], blocked: [], myCampaigns: [], threads: [], following: [], notifications: [] });

/* ───────── Row mappers (live) ───────── */
type Row = Record<string, unknown>;
const toPerson = (r: Row): Person => ({
  id: String(r.id), name: (r.name as string) || "Fellowsheap member", username: (r.username as string) ?? null,
  avatarUrl: (r.avatar_url as string) ?? null, verified: Boolean(r.verified),
});
const toCampaign = (r: Row): Campaign => ({
  id: String(r.id), title: String(r.title), category: r.category as CategoryId, description: String(r.description ?? ""),
  goalCents: Number(r.goal_cents), raisedCents: Number(r.raised_cents ?? 0), supporters: Number(r.supporters ?? 0),
  coverUrl: (r.cover_url as string) ?? null, photos: (r.photos as string[]) ?? [], college: String(r.college ?? ""), location: String(r.location ?? ""),
  status: r.status as CampaignStatus, reviewNote: (r.review_note as string) ?? null, createdAt: String(r.created_at),
  closedAt: (r.closed_at as string) ?? null, student: toPerson((r.student as Row) ?? {}),
});
const toDetail = (r: Row): CampaignDetail => ({
  ...toCampaign(r),
  updates: ((r.updates as Row[]) ?? []).map((u) => ({ id: String(u.id), body: String(u.body), photoUrl: (u.photo_url as string) ?? null, createdAt: String(u.created_at) })),
  recent: ((r.recent as Row[]) ?? []).map((d) => ({
    id: String(d.id), name: (d.name as string) ?? null, username: (d.username as string) ?? null,
    amountCents: Number(d.amount_cents), message: (d.message as string) ?? null, createdAt: String(d.created_at),
  })),
  studentCollege: (r.student_college as string) ?? null,
  studentBio: String(r.student_bio ?? ""),
});
interface ThreadRow { id: string; peer_id: string; peer_name: string; peer_username: string | null; peer_avatar: string | null; peer_student: boolean; status: Thread["status"]; requested_by_me: boolean; unread: number; last_at: string; last_body: string | null; last_from_me: boolean | null }
interface MsgRow { id: string; thread_id: string; sender_id: string | null; body: string; flagged: boolean; created_at: string; read_at?: string | null }
interface ReactionRow { message_id: string; user_id: string; thread_id: string; emoji: string }
export const REACTIONS = ["❤️", "👍", "😂", "🙏", "😮", "😢", "🎉", "🔥"] as const;
const toThread = (r: ThreadRow, prev?: Thread): Thread => ({
  id: r.id, peer: { id: r.peer_id, name: r.peer_name || "Fellowsheap member", username: r.peer_username, avatarUrl: r.peer_avatar, verified: r.peer_student },
  status: r.status, requestedByMe: r.requested_by_me, unread: r.unread, lastAt: r.last_at, lastText: r.last_body ?? undefined,
  lastFromMe: r.last_from_me ?? undefined, messages: prev?.messages ?? [], loaded: prev?.loaded ?? false,
});
const toMsg = (r: MsgRow, me: string, reactions: Reaction[] = []): Message => ({ id: r.id, fromMe: r.sender_id === me, text: r.body, at: r.created_at, flagged: r.flagged, readAt: r.read_at ?? null, reactions });
/** Apply a change to one message wherever it lives. */
const patchMsg = (threads: Thread[], threadId: string | null, msgId: string, f: (m: Message) => Message | null): Thread[] =>
  threads.map((t) => (threadId && t.id !== threadId) || !t.messages.some((m) => m.id === msgId) ? t : {
    ...t, messages: t.messages.flatMap((m) => { if (m.id !== msgId) return [m]; const n = f(m); return n ? [n] : []; }),
  });
const withReaction = (m: Message, userId: string, emoji: string | null): Message => ({
  ...m, reactions: [...(m.reactions ?? []).filter((r) => r.userId !== userId), ...(emoji ? [{ userId, emoji }] : [])],
});

export interface DonationInput { campaignId: string; amountCents: number; tipCents: number; anonymous: boolean; message: string }

interface Store extends Data {
  loadNotifications: () => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  setFollow: (userId: string, on: boolean) => Promise<boolean>;
  updatePrefs: (p: Partial<NotificationPrefs>) => Promise<void>;
  loadBlocked: () => Promise<Person[]>;
  loadMyDonations: () => Promise<MyDonation[]>;
  loadMySupporters: () => Promise<MySupporter[]>;
  deleteAccount: () => Promise<boolean>;
  mode: "preview" | "live";
  campaigns: Campaign[];
  session: Session | null;
  signedIn: boolean;
  hydrated: boolean;
  loading: boolean;
  onboarded: boolean;
  toast: string | null;
  unread: number;
  showToast: (t: string) => void;
  /** Sends signed-out visitors to sign in. Returns true when the action may proceed. */
  requireAccount: () => boolean;
  refresh: () => Promise<void>;
  campaign: (id: string) => Campaign | undefined;
  loadCampaign: (id: string) => Promise<CampaignDetail | null>;
  loadProfile: (username: string) => Promise<PublicProfile | null>;
  toggleSave: (id: string) => Promise<void>;
  donate: (d: DonationInput) => Promise<boolean>;
  confirmDonation: (sessionId: string, campaignId: string) => Promise<{ status: DonationConfirmation; amountCents?: number }>;
  requestSchoolCode: (email: string) => Promise<string | null>;
  verifySchoolCode: (code: string) => Promise<boolean>;
  saveCampaign: (input: CampaignInput, opts: { id?: string; submit: boolean }) => Promise<string | null>;
  setCampaignStatus: (id: string, status: "pending" | "closed" | "draft") => Promise<boolean>;
  postUpdate: (campaignId: string, body: string) => Promise<boolean>;
  deleteUpdate: (updateId: string) => Promise<void>;
  uploadPhoto: (file: File) => Promise<string | null>;
  uploadDocument: (campaignId: string, file: File) => Promise<boolean>;
  connectPayouts: () => Promise<void>;
  refreshPayouts: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Me, "name" | "username" | "bio" | "avatarUrl" | "college" | "allowRequests"> & ProfileDetails>) => Promise<boolean>;
  sendMessage: (peerId: string, text: string) => Promise<string | null>;
  openThread: (id: string) => Promise<void>;
  reactMessage: (threadId: string, msgId: string, emoji: string | null) => Promise<void>;
  unsendMessage: (threadId: string, msgId: string) => Promise<void>;
  respondThread: (id: string, accept: boolean) => Promise<void>;
  setBlocked: (peerId: string, blocked: boolean) => Promise<void>;
  report: (r: { subjectId: string; campaignId?: string; reason: string; details?: string }) => Promise<void>;
  finishOnboarding: () => void;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);
const DEMO_KEY = "fellowsheap:fund:v1";
const DEMO_CAMPAIGNS_KEY = "fellowsheap:fund:campaigns:v1";
const ONBOARD_KEY = "fellowsheap:onboarded";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [data, setData] = useState<Data>(LIVE ? emptyData : demoData);
  const [campaigns, setCampaigns] = useState<Campaign[]>(LIVE ? [] : DEMO_CAMPAIGNS);
  const [demoDetails, setDemoDetails] = useState<CampaignDetail[]>(DEMO_CAMPAIGNS);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(LIVE);
  const [onboarded, setOnboarded] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const donationAttempt = useRef<{ payload: string; key: string } | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const showToast = useCallback((t: string) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);
  const fail = useCallback((e: unknown) => { showToast(errText(e)); }, [showToast]);

  /* ───────── Preview persistence ───────── */
  useEffect(() => {
    try {
      setOnboarded(localStorage.getItem(ONBOARD_KEY) === "1");
      if (!LIVE) {
        const raw = localStorage.getItem(DEMO_KEY);
        if (raw) setData({ ...demoData(), ...JSON.parse(raw) });
        const rawC = localStorage.getItem(DEMO_CAMPAIGNS_KEY);
        if (rawC) { const list = JSON.parse(rawC) as CampaignDetail[]; setDemoDetails(list); setCampaigns(list.filter((c) => c.status === "active")); }
      }
    } catch {}
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated || LIVE) return;
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(data));
      localStorage.setItem(DEMO_CAMPAIGNS_KEY, JSON.stringify(demoDetails));
    } catch {}
  }, [data, demoDetails, hydrated]);
  // Preview: keep the public list and my campaigns in step with the detail records
  useEffect(() => {
    if (LIVE) return;
    setCampaigns(demoDetails.filter((c) => c.status === "active"));
    setData((d) => ({ ...d, myCampaigns: demoDetails.filter((c) => c.student.id === d.me.id) }));
  }, [demoDetails]);

  /* ───────── Live loading ───────── */
  const loadExplore = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    const { data: rows, error } = await sb.rpc("explore_campaigns");
    if (!error && rows) setCampaigns((rows as Row[]).map(toCampaign));
  }, []);
  const loadAccount = useCallback(async (s: Session | null) => {
    const sb = getSupabase();
    if (!sb) return;
    if (!s) { setData(emptyData()); return; }
    const [acct, th] = await Promise.all([sb.rpc("my_account"), sb.rpc("my_threads")]);
    const a = acct.data as Row | null;
    if (!a) { setData({ ...emptyData(), me: { ...GUEST, id: s.user.id, email: s.user.email ?? "" } }); return; }
    setData((prev) => ({
      me: {
        ...toDetails(a),
        id: String(a.id), email: s.user.email ?? "", name: (a.name as string) || (s.user.email ?? "").split("@")[0],
        username: (a.username as string) ?? null, bio: String(a.bio ?? ""), avatarUrl: (a.avatar_url as string) ?? null,
        college: (a.college as string) ?? null, schoolEmail: (a.school_email as string) ?? null, student: Boolean(a.student),
        allowRequests: a.allow_requests !== false, isAdmin: Boolean(a.is_admin),
        payouts: (a.payouts as Me["payouts"]) ?? null, pendingCodeEmail: (a.pending_code_email as string) ?? null,
        testBilling: Boolean(a.test_billing),
        prefs: { ...GUEST.prefs, ...((a.notification_prefs as Partial<NotificationPrefs>) ?? {}) },
        unreadNotifications: Number(a.unread_notifications ?? 0),
      },
      following: (a.following_ids as string[]) ?? [],
      notifications: prev.notifications,
      saved: (a.saved as string[]) ?? [],
      blocked: (a.blocked as string[]) ?? [],
      myCampaigns: ((a.campaigns as Row[]) ?? []).map(toCampaign),
      threads: ((th.data ?? []) as ThreadRow[]).map((r) => toThread(r, prev.threads.find((t) => t.id === r.id))),
    }));
  }, []);
  const refresh = useCallback(async () => {
    if (!LIVE) return;
    const sb = getSupabase()!;
    const { data: s } = await sb.auth.getSession();
    await Promise.all([loadExplore(), loadAccount(s.session)]);
  }, [loadAccount, loadExplore]);

  useEffect(() => {
    if (!LIVE) return;
    const sb = getSupabase()!;
    let first = true;
    sb.auth.getSession().then(async ({ data: s }) => {
      setSession(s.session);
      await Promise.all([loadExplore(), loadAccount(s.session)]);
      setLoading(false);
      first = false;
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (!first && (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED")) { loadAccount(s); loadExplore(); }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadAccount, loadExplore]);

  // Realtime: new messages in any of my threads
  const userId = session?.user.id;
  useEffect(() => {
    if (!LIVE || !userId) return;
    const sb = getSupabase()!;
    const ch = sb.channel(`dm:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "thread_messages" }, (payload) => {
        const r = payload.new as MsgRow;
        const known = dataRef.current.threads.find((t) => t.id === r.thread_id);
        if (!known) { loadAccount(session); return; }
        const m = toMsg(r, userId);
        setData((d) => ({
          ...d,
          threads: d.threads.map((t) => t.id !== r.thread_id ? t : {
            ...t,
            messages: t.loaded && !t.messages.some((x) => x.id === m.id) ? [...t.messages.filter((x) => !x.id.startsWith("tmp-")), m] : t.messages,
            unread: m.fromMe ? t.unread : t.unread + 1, lastAt: m.at, lastText: m.text, lastFromMe: m.fromMe,
            status: !m.fromMe && t.requestedByMe && t.status === "request" ? "accepted" : t.status,
          }).sort((a, b) => +new Date(b.lastAt ?? 0) - +new Date(a.lastAt ?? 0)),
        }));
      })
      // Read receipts: my sent messages get read_at when the other person opens the thread
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "thread_messages" }, (payload) => {
        const r = payload.new as MsgRow;
        setData((d) => ({ ...d, threads: patchMsg(d.threads, r.thread_id, r.id, (m) => ({ ...m, readAt: r.read_at ?? null })) }));
      })
      // Unsent messages disappear for both people
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "thread_messages" }, (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (id) setData((d) => ({ ...d, threads: patchMsg(d.threads, null, id, () => null) }));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "thread_message_reactions" }, (payload) => {
        const r = (payload.eventType === "DELETE" ? payload.old : payload.new) as Partial<ReactionRow>;
        if (!r.message_id || !r.user_id) return;
        const emoji = payload.eventType === "DELETE" ? null : r.emoji ?? null;
        setData((d) => ({ ...d, threads: patchMsg(d.threads, null, r.message_id!, (m) => withReaction(m, r.user_id!, emoji)) }));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => {
        setData((d) => ({ ...d, me: { ...d.me, unreadNotifications: d.me.unreadNotifications + 1 } }));
      })
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [userId, session, loadAccount]);

  /* ───────── Helpers ───────── */
  const signedIn = LIVE ? Boolean(session) : true;
  const requireAccount = useCallback(() => {
    if (signedIn) return true;
    showToast("Sign in to continue");
    router.push("/sign-in");
    return false;
  }, [signedIn, router, showToast]);
  const sb = getSupabase();
  const set = setData;
  const authHeaders = useCallback((): Record<string, string> => (
    session ? { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" }
  ), [session]);
  const campaign = useCallback((id: string) => campaigns.find((c) => c.id === id) ?? data.myCampaigns.find((c) => c.id === id), [campaigns, data.myCampaigns]);
  const unread = data.threads.reduce((n, t) => n + (t.status === "declined" || t.lastFromMe ? 0 : t.unread), 0);

  /* ───────── Actions ───────── */
  const store: Store = useMemo(() => ({
    ...data, mode: LIVE ? "live" : "preview", campaigns, session, signedIn, hydrated, loading, onboarded, toast, unread,
    showToast, requireAccount, refresh, campaign,

    loadCampaign: async (id) => {
      if (!LIVE) return demoDetails.find((c) => c.id === id) ?? null;
      const { data: row, error } = await sb!.rpc("campaign_detail", { p_id: id });
      if (error || !row) return null;
      return toDetail(row as Row);
    },

    loadProfile: async (username) => {
      if (!LIVE) {
        const me = data.me;
        if (username === me.username || username === me.id) {
          return { major: me.major, degree: me.degree, academicYear: me.academicYear, gradYear: me.gradYear, city: me.city, state: me.state, career: me.career, interests: me.interests, languages: me.languages, links: me.links, id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl, verified: me.student, bio: me.bio, college: me.college, joined: new Date().toISOString(), allowRequests: me.allowRequests, followers: 3, following: data.following.length, iFollow: false, supported: 2, campaigns: data.myCampaigns };
        }
        const c = demoDetails.find((x) => x.student.username === username || x.student.id === username);
        const p = c?.student ?? data.threads.find((t) => t.peer.username === username)?.peer;
        if (!p) return null;
        return { ...p, ...NO_DETAILS, bio: c?.studentBio ?? "", college: c?.studentCollege ?? null, joined: new Date(Date.now() - 90 * 864e5).toISOString(), allowRequests: true, followers: 12 + (data.following.includes(p.id) ? 1 : 0), following: 4, iFollow: data.following.includes(p.id), supported: 1, campaigns: demoDetails.filter((x) => x.student.id === p.id && x.status === "active") };
      }
      const { data: row } = await sb!.rpc("public_profile", { p_username: username });
      if (!row) return null;
      const r = row as Row;
      return { ...toPerson(r), ...toDetails(r), bio: String(r.bio ?? ""), college: (r.college as string) ?? null, joined: String(r.joined), allowRequests: r.allow_requests !== false,
        followers: Number(r.followers ?? 0), following: Number(r.following ?? 0), iFollow: Boolean(r.i_follow), supported: Number(r.supported ?? 0),
        campaigns: ((r.campaigns as Row[]) ?? []).map(toCampaign) };
    },

    toggleSave: async (id) => {
      if (!requireAccount()) return;
      const on = !data.saved.includes(id);
      set((d) => ({ ...d, saved: on ? [id, ...d.saved] : d.saved.filter((x) => x !== id) }));
      showToast(on ? "Bookmarked" : "Bookmark removed");
      if (!LIVE) return;
      const { error } = on
        ? await sb!.from("saved_campaigns").insert({ user_id: data.me.id, campaign_id: id })
        : await sb!.from("saved_campaigns").delete().match({ user_id: data.me.id, campaign_id: id });
      if (error) { fail(error); set((d) => ({ ...d, saved: on ? d.saved.filter((x) => x !== id) : [id, ...d.saved] })); }
    },

    donate: async (d) => {
      if (!LIVE) {
        const donor = d.anonymous ? null : data.me.name;
        setDemoDetails((list) => list.map((c) => c.id !== d.campaignId ? c : {
          ...c, raisedCents: c.raisedCents + d.amountCents, supporters: c.supporters + 1,
          recent: [{ id: uid(), name: donor, username: d.anonymous ? null : data.me.username, amountCents: d.amountCents, message: d.message.trim() || null, createdAt: new Date().toISOString() }, ...c.recent],
        }));
        return true;
      }
      const payload = JSON.stringify(d);
      const attemptIdentity = JSON.stringify({ donation: d, donor: session?.user.id ?? null });
      if (donationAttempt.current?.payload !== attemptIdentity) donationAttempt.current = { payload: attemptIdentity, key: crypto.randomUUID() };
      try {
        const res = await fetch("/api/stripe/checkout", { method: "POST", headers: { ...authHeaders(), "Idempotency-Key": donationAttempt.current.key }, body: payload });
        const body = await res.json().catch(() => ({}));
        if (res.ok && typeof body.url === "string") { donationAttempt.current = null; window.location.href = body.url; return true; }
        if (res.status === 409 && (body.code === "checkout_closed" || body.code === "already_paid")) donationAttempt.current = null;
        showToast(body.error ?? "Couldn't start the donation. Try again.");
      } catch {
        showToast("Couldn't connect to checkout. Try again.");
      }
      return false;
    },

    confirmDonation: async (sessionId, campaignId) => {
      if (!LIVE) return { status: "failed" };
      try {
        const res = await fetch("/api/stripe/confirm", { method: "POST", headers: authHeaders(), body: JSON.stringify({ sessionId, campaignId }) });
        const body = await res.json().catch(() => ({}));
        if (res.ok && body.status === "confirmed") { loadExplore(); return { status: "confirmed", amountCents: body.amountCents }; }
        if (res.ok && body.status === "pending") return { status: "pending" };
      } catch {}
      return { status: "failed" };
    },

    requestSchoolCode: async (email) => {
      if (!requireAccount()) return "Sign in first";
      if (!LIVE) {
        if (!/^[^@\s]+@([a-z0-9-]+\.)+edu$/i.test(email.trim())) return "Use your school email address ending in .edu";
        set((d) => ({ ...d, me: { ...d.me, pendingCodeEmail: email.trim().toLowerCase() } }));
        showToast("Preview: any 6-digit code works");
        return null;
      }
      const res = await fetch("/api/verify-school", { method: "POST", headers: authHeaders(), body: JSON.stringify({ email }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return body.error ?? "Couldn't send the code. Try again.";
      set((d) => ({ ...d, me: { ...d.me, pendingCodeEmail: email.trim().toLowerCase() } }));
      return null;
    },

    verifySchoolCode: async (code) => {
      if (!LIVE) {
        if (!/^\d{6}$/.test(code.trim())) { showToast("Enter the 6-digit code"); return false; }
        set((d) => ({ ...d, me: { ...d.me, student: true, schoolEmail: d.me.pendingCodeEmail, pendingCodeEmail: null } }));
        showToast("You're verified");
        return true;
      }
      const { data: ok, error } = await sb!.rpc("verify_school_code", { p_code: code });
      if (error) { fail(error); return false; }
      if (!ok) { showToast("That code doesn't match. Check the email and try again."); return false; }
      await loadAccount(session);
      showToast("You're verified");
      return true;
    },

    saveCampaign: async (input, { id, submit }) => {
      if (!requireAccount()) return null;
      const status: CampaignStatus = submit ? "pending" : "draft";
      if (!LIVE) {
        const me = data.me;
        const existing = id ? demoDetails.find((c) => c.id === id) : undefined;
        const nextId = id ?? `c-${uid()}`;
        // Preview: campaigns are approved right away so you can see them in Explore.
        const nextStatus: CampaignStatus = submit ? "active" : existing?.status === "active" ? "active" : "draft";
        const rec: CampaignDetail = {
          ...(existing ?? { raisedCents: 0, supporters: 0, updates: [], recent: [], createdAt: new Date().toISOString(), closedAt: null, reviewNote: null, studentBio: me.bio, studentCollege: me.college }),
          ...input, id: nextId, status: nextStatus,
          student: { id: me.id, name: me.name, username: me.username, avatarUrl: me.avatarUrl, verified: me.student },
        };
        setDemoDetails((list) => existing ? list.map((c) => c.id === nextId ? rec : c) : [rec, ...list]);
        return nextId;
      }
      const row = {
        title: input.title.trim(), category: input.category, description: input.description.trim(), goal_cents: input.goalCents,
        cover_url: input.coverUrl, photos: input.photos, college: input.college.trim(), location: input.location.trim(),
      };
      if (id) {
        const current = data.myCampaigns.find((c) => c.id === id);
        const patch = current && current.status !== "active" ? { ...row, status } : row;
        const { error } = await sb!.from("campaigns").update(patch).eq("id", id);
        if (error) { fail(error); return null; }
        await loadAccount(session);
        return id;
      }
      const { data: created, error } = await sb!.from("campaigns").insert({ ...row, student_id: data.me.id, status }).select("id").single();
      if (error) { fail(error); return null; }
      await loadAccount(session);
      return created.id as string;
    },

    setCampaignStatus: async (id, status) => {
      if (!LIVE) {
        setDemoDetails((list) => list.map((c) => c.id === id ? { ...c, status: status === "pending" ? "active" : status, closedAt: status === "closed" ? new Date().toISOString() : c.closedAt } : c));
        return true;
      }
      const { error } = await sb!.from("campaigns").update({ status }).eq("id", id);
      if (error) { fail(error); return false; }
      await Promise.all([loadAccount(session), loadExplore()]);
      return true;
    },

    postUpdate: async (campaignId, body) => {
      if (!LIVE) {
        setDemoDetails((list) => list.map((c) => c.id === campaignId ? { ...c, updates: [{ id: uid(), body: body.trim(), photoUrl: null, createdAt: new Date().toISOString() }, ...c.updates] } : c));
        showToast("Update posted");
        return true;
      }
      const { error } = await sb!.from("campaign_updates").insert({ campaign_id: campaignId, body: body.trim() });
      if (error) { fail(error); return false; }
      showToast("Update posted");
      return true;
    },

    deleteUpdate: async (updateId) => {
      if (!LIVE) { setDemoDetails((list) => list.map((c) => ({ ...c, updates: c.updates.filter((u) => u.id !== updateId) }))); return; }
      const { error } = await sb!.from("campaign_updates").delete().eq("id", updateId);
      if (error) fail(error);
    },

    uploadPhoto: async (file) => {
      if (!requireAccount()) return null;
      if (!file.type.startsWith("image/")) { showToast("Choose a photo (JPEG, PNG, WebP or HEIC)"); return null; }
      if (LIVE) {
        try {
          const blob = await downscale(file);
          const ext = blob.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg").toLowerCase();
          const path = `${data.me.id}/${Date.now()}-${uid()}.${ext}`;
          const { error } = await sb!.storage.from("campaign-photos").upload(path, blob, { contentType: blob.type || file.type, cacheControl: "31536000" });
          if (error) throw error;
          return sb!.storage.from("campaign-photos").getPublicUrl(path).data.publicUrl;
        } catch {
          showToast(navigator.onLine ? `Couldn't upload ${file.name}. Try a different photo.` : "You're offline. Reconnect and try the upload again.");
          return null;
        }
      }
      const blob = await downscale(file, 720, 0.8);
      return await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(blob); });
    },

    uploadDocument: async (campaignId, file) => {
      if (file.size > 10 * 1024 * 1024) { showToast("Files must be under 10 MB"); return false; }
      if (!LIVE) { showToast("Document attached (preview)"); return true; }
      const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
      const path = `${data.me.id}/${campaignId}/${Date.now()}-${safe}`;
      const up = await sb!.storage.from("campaign-docs").upload(path, file, { contentType: file.type || "application/octet-stream" });
      if (up.error) { fail(up.error); return false; }
      const { error } = await sb!.from("campaign_documents").insert({ campaign_id: campaignId, owner_id: data.me.id, path, name: file.name.slice(0, 120) });
      if (error) { fail(error); return false; }
      showToast("Document attached. Only the review team can see it.");
      return true;
    },

    connectPayouts: async () => {
      if (!LIVE) { set((d) => ({ ...d, me: { ...d.me, payouts: { connected: true, enabled: true } } })); showToast("Payouts connected (preview)"); return; }
      try {
        const res = await fetch("/api/stripe/connect", { method: "POST", headers: authHeaders() });
        const body = await res.json().catch(() => ({}));
        if (res.ok && typeof body.url === "string") { window.location.href = body.url; return; }
        showToast(body.error ?? "Couldn't open payout setup. Try again.");
      } catch { showToast("Couldn't connect to payout setup. Try again."); }
    },

    refreshPayouts: async () => {
      if (!LIVE) return;
      await fetch("/api/stripe/connect", { method: "GET", headers: authHeaders() }).catch(() => null);
      await loadAccount(session);
    },

    updateProfile: async (patch) => {
      if (!requireAccount()) return false;
      if (LIVE) {
        const upd: Record<string, unknown> = {};
        if (patch.name !== undefined) {
          const name = patch.name.trim().slice(0, 60);
          const [first, ...rest] = name.split(/\s+/);
          upd.display_name = name; upd.first_name = first ?? ""; upd.last_initial = (rest.join(" ")[0] ?? "").toUpperCase();
        }
        if (patch.username !== undefined) upd.username = patch.username ? patch.username.toLowerCase() : null;
        if (patch.bio !== undefined) upd.bio = patch.bio.slice(0, 500);
        if (patch.avatarUrl !== undefined) upd.avatar_url = patch.avatarUrl;
        if (patch.college !== undefined) upd.college = patch.college?.trim() || null;
        if (patch.allowRequests !== undefined) upd.allow_requests = patch.allowRequests;
        const txt = (v: string | null | undefined, n: number) => (v ?? "").trim().slice(0, n) || null;
        if (patch.major !== undefined) upd.major = txt(patch.major, 80);
        if (patch.degree !== undefined) upd.degree = patch.degree;
        if (patch.academicYear !== undefined) upd.academic_year = patch.academicYear;
        if (patch.gradYear !== undefined) upd.grad_year = patch.gradYear;
        if (patch.city !== undefined) upd.city = txt(patch.city, 60);
        if (patch.state !== undefined) upd.state = txt(patch.state, 40);
        if (patch.career !== undefined) upd.career = txt(patch.career, 200);
        if (patch.interests !== undefined) upd.interests = patch.interests.map((x) => x.trim().slice(0, 30)).filter(Boolean).slice(0, 10);
        if (patch.links !== undefined) upd.links = cleanLinks(patch.links);
        if (patch.languages !== undefined) upd.languages = patch.languages.map((x) => x.trim().slice(0, 30)).filter(Boolean).slice(0, 10);
        const { error } = await sb!.from("profiles").update(upd).eq("id", data.me.id);
        if (error) {
          showToast(error.message.includes("profiles_username_key") ? "That username is taken" : error.message.includes("username_format") ? "Usernames are 3 to 20 letters, numbers or _" : errText(error));
          return false;
        }
        await loadAccount(session);
        return true;
      }
      set((d) => ({ ...d, me: { ...d.me, ...patch, ...(patch.links ? { links: cleanLinks(patch.links) } : {}) } }));
      return true;
    },

    sendMessage: async (peerId, text) => {
      if (!requireAccount()) return null;
      const existing = data.threads.find((t) => t.peer.id === peerId);
      const now = new Date().toISOString();
      if (LIVE) {
        const tmp: Message = { id: `tmp-${uid()}`, fromMe: true, text, at: now, flagged: false };
        if (existing) set((d) => ({ ...d, threads: d.threads.map((t) => t.id === existing.id ? { ...t, messages: [...t.messages, tmp], lastAt: now, lastText: text, lastFromMe: true } : t) }));
        const { data: threadId, error } = await sb!.rpc("send_dm", { p_peer: peerId, p_body: text });
        if (error) {
          fail(error);
          if (existing) set((d) => ({ ...d, threads: d.threads.map((t) => t.id === existing.id ? { ...t, messages: t.messages.filter((m) => m.id !== tmp.id) } : t) }));
          return null;
        }
        if (!existing) await loadAccount(session);
        return threadId as string;
      }
      const msg: Message = { id: uid(), fromMe: true, text, at: now, flagged: /venmo|cash ?app|zelle|paypal|\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/i.test(text) };
      if (existing) {
        set((d) => ({ ...d, threads: d.threads.map((t) => t.id === existing.id ? { ...t, status: t.status === "request" && !t.requestedByMe ? "accepted" : t.status, messages: [...t.messages, msg], lastAt: now, lastText: text, lastFromMe: true } : t) }));
        // Preview: pretend the other person reads it a moment later
        setTimeout(() => set((d) => ({ ...d, threads: patchMsg(d.threads, existing.id, msg.id, (m) => ({ ...m, readAt: new Date().toISOString() })) })), 2500);
        return existing.id;
      }
      const peer = demoDetails.find((c) => c.student.id === peerId)?.student ?? { id: peerId, name: "Fellowsheap member", username: null, avatarUrl: null, verified: false };
      const id = uid();
      set((d) => ({ ...d, threads: [{ id, peer, status: "request", requestedByMe: true, unread: 0, loaded: true, messages: [msg], lastAt: now, lastText: text, lastFromMe: true }, ...d.threads] }));
      return id;
    },

    openThread: async (id) => {
      const t = data.threads.find((x) => x.id === id);
      if (!t) return;
      if (!LIVE) { if (t.unread) set((d) => ({ ...d, threads: d.threads.map((x) => x.id === id ? { ...x, unread: 0 } : x) })); return; }
      // Already loaded (a new message arrived while the thread is open): just mark it read
      if (t.loaded) {
        set((d) => ({ ...d, threads: d.threads.map((x) => x.id === id ? { ...x, unread: 0 } : x) }));
        if (t.unread) await sb!.rpc("mark_thread_read", { p_thread: id });
        return;
      }
      const [{ data: rows, error }, { data: rx }] = await Promise.all([
        sb!.from("thread_messages").select("id, thread_id, sender_id, body, flagged, created_at, read_at").eq("thread_id", id).order("created_at").limit(500),
        sb!.from("thread_message_reactions").select("message_id, user_id, thread_id, emoji").eq("thread_id", id),
      ]);
      if (error) return fail(error);
      const byMsg = new Map<string, Reaction[]>();
      for (const r of (rx ?? []) as ReactionRow[]) byMsg.set(r.message_id, [...(byMsg.get(r.message_id) ?? []), { userId: r.user_id, emoji: r.emoji }]);
      set((d) => ({ ...d, threads: d.threads.map((x) => x.id === id ? { ...x, loaded: true, unread: 0, messages: (rows as MsgRow[]).map((r) => toMsg(r, d.me.id, byMsg.get(r.id))) } : x) }));
      // Builders are lazy: without await the update never runs
      if (t.unread) await sb!.rpc("mark_thread_read", { p_thread: id });
    },

    reactMessage: async (threadId, msgId, emoji) => {
      const me = data.me.id;
      const before = data.threads.find((t) => t.id === threadId)?.messages.find((m) => m.id === msgId)?.reactions?.find((r) => r.userId === me)?.emoji ?? null;
      set((d) => ({ ...d, threads: patchMsg(d.threads, threadId, msgId, (m) => withReaction(m, me, emoji)) }));
      if (!LIVE) return;
      const { error } = await sb!.rpc("react_message", { p_message: msgId, p_emoji: emoji });
      if (error) { fail(error); set((d) => ({ ...d, threads: patchMsg(d.threads, threadId, msgId, (m) => withReaction(m, me, before)) })); }
    },

    unsendMessage: async (threadId, msgId) => {
      const t = data.threads.find((x) => x.id === threadId);
      const msg = t?.messages.find((m) => m.id === msgId);
      if (!t || !msg) return;
      set((d) => ({ ...d, threads: patchMsg(d.threads, threadId, msgId, () => null) }));
      if (!LIVE) return;
      const { error } = await sb!.rpc("unsend_message", { p_message: msgId });
      if (error) { fail(error); set((d) => ({ ...d, threads: d.threads.map((x) => x.id === threadId ? { ...x, messages: [...x.messages, msg].sort((a, b) => +new Date(a.at) - +new Date(b.at)) } : x) })); }
    },

    respondThread: async (id, accept) => {
      if (LIVE) { const { error } = await sb!.rpc("respond_thread", { p_thread: id, p_accept: accept }); if (error) return fail(error); }
      set((d) => ({ ...d, threads: accept ? d.threads.map((t) => t.id === id ? { ...t, status: "accepted" } : t) : d.threads.filter((t) => t.id !== id) }));
      showToast(accept ? "Request accepted" : "Request declined");
    },

    setBlocked: async (peerId, blocked) => {
      if (!requireAccount()) return;
      if (LIVE) {
        const { error } = blocked
          ? await sb!.from("blocks").insert({ blocker_id: data.me.id, blocked_id: peerId })
          : await sb!.from("blocks").delete().match({ blocker_id: data.me.id, blocked_id: peerId });
        if (error) return fail(error);
        loadExplore();
      }
      set((d) => ({ ...d, blocked: blocked ? [...d.blocked, peerId] : d.blocked.filter((x) => x !== peerId) }));
    },

    report: async ({ subjectId, campaignId, reason, details }) => {
      if (!requireAccount()) return;
      if (LIVE) {
        const { error } = await sb!.from("reports").insert({ reporter_id: data.me.id, subject_id: subjectId, campaign_id: campaignId ?? null, reason, details: details?.trim() || null });
        if (error) return fail(error);
      }
      showToast("Report sent. Our team will review it.");
    },

    loadNotifications: async () => {
      if (!LIVE || !session) return;
      const { data: rows } = await sb!.rpc("my_notifications");
      const list: AppNotification[] = ((rows ?? []) as Row[]).map((r) => ({
        id: String(r.id), kind: r.kind as AppNotification["kind"], createdAt: String(r.created_at), read: Boolean(r.read),
        amountCents: (r.amount_cents as number) ?? null, body: (r.body as string) ?? null, threadId: (r.thread_id as string) ?? null,
        campaignId: (r.campaign_id as string) ?? null, campaignTitle: (r.campaign_title as string) ?? null,
        actor: r.actor ? toPerson(r.actor as Row) : null,
      }));
      set((d) => ({ ...d, notifications: list }));
    },

    markNotificationsRead: async () => {
      set((d) => ({ ...d, me: { ...d.me, unreadNotifications: 0 }, notifications: d.notifications.map((n) => ({ ...n, read: true })) }));
      if (LIVE && session) await sb!.rpc("mark_notifications_read");
    },

    setFollow: async (userId, on) => {
      if (!requireAccount()) return false;
      set((d) => ({ ...d, following: on ? [...d.following, userId] : d.following.filter((x) => x !== userId) }));
      if (LIVE) {
        const { error } = await sb!.rpc("set_follow", { p_user: userId, p_on: on });
        if (error) { fail(error); set((d) => ({ ...d, following: on ? d.following.filter((x) => x !== userId) : [...d.following, userId] })); return false; }
      }
      showToast(on ? "Following" : "Unfollowed");
      return true;
    },

    updatePrefs: async (p) => {
      const next = { ...data.me.prefs, ...p };
      set((d) => ({ ...d, me: { ...d.me, prefs: next } }));
      if (LIVE) {
        const { error } = await sb!.from("profiles").update({ notification_prefs: next }).eq("id", data.me.id);
        if (error) fail(error);
      }
    },

    loadBlocked: async () => {
      if (!LIVE) return demoDetails.map((c) => c.student).filter((p) => data.blocked.includes(p.id));
      const { data: rows } = await sb!.rpc("my_blocked");
      return ((rows ?? []) as Row[]).map((r) => toPerson({ ...r, verified: false }));
    },

    loadMyDonations: async () => {
      if (!LIVE) {
        const out: MyDonation[] = [];
        demoDetails.forEach((c) => c.recent.forEach((d) => { if (d.name === data.me.name || (d.name === null && d.id.length === 8)) out.push({
          id: d.id, amountCents: d.amountCents, tipCents: 0, anonymous: d.name === null, message: d.message, test: true, createdAt: d.createdAt,
          campaign: { id: c.id, title: c.title, category: c.category, coverUrl: c.coverUrl, status: c.status }, student: c.student,
        }); }));
        return out.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      }
      if (!session) return [];
      const { data: rows } = await sb!.rpc("my_donations");
      return ((rows ?? []) as Row[]).map((r) => {
        const c = r.campaign as Row;
        return {
          id: String(r.id), amountCents: Number(r.amount_cents), tipCents: Number(r.tip_cents ?? 0), anonymous: Boolean(r.anonymous),
          message: (r.message as string) ?? null, test: Boolean(r.test), createdAt: String(r.created_at),
          campaign: { id: String(c.id), title: String(c.title), category: c.category as CategoryId, coverUrl: (c.cover_url as string) ?? null, status: c.status as CampaignStatus },
          student: toPerson(r.student as Row),
        };
      });
    },

    loadMySupporters: async () => {
      if (!LIVE) {
        const map = new Map<string, MySupporter>();
        demoDetails.filter((c) => c.student.id === data.me.id).forEach((c) => c.recent.forEach((d) => {
          const id = d.name ? d.username ?? d.name : "anonymous";
          const p = map.get(id);
          map.set(id, { id, person: d.name ? { id, name: d.name, username: d.username, avatarUrl: null, verified: false } : null,
            totalCents: (p?.totalCents ?? 0) + d.amountCents, count: (p?.count ?? 0) + 1, lastAt: p?.lastAt ?? d.createdAt, lastMessage: p?.lastMessage ?? d.message });
        }));
        return [...map.values()];
      }
      if (!session) return [];
      const { data: rows } = await sb!.rpc("my_supporters");
      return ((rows ?? []) as Row[]).map((r) => ({
        id: String(r.id), person: r.name ? toPerson(r) : null, totalCents: Number(r.total_cents), count: Number(r.count),
        lastAt: String(r.last_at), lastMessage: (r.last_message as string) ?? null,
      }));
    },

    deleteAccount: async () => {
      if (!LIVE) { showToast("Preview: nothing to delete"); return false; }
      const { error } = await sb!.rpc("delete_my_account");
      if (error) { fail(error); return false; }
      await sb!.auth.signOut();
      setSession(null); setData(emptyData());
      showToast("Your account was deleted");
      return true;
    },

    finishOnboarding: () => { try { localStorage.setItem(ONBOARD_KEY, "1"); } catch {} setOnboarded(true); },
    signOut: async () => { await sb?.auth.signOut(); setSession(null); setData(emptyData()); },
  }), [data, campaigns, demoDetails, session, signedIn, hydrated, loading, onboarded, toast, unread, showToast, requireAccount, refresh, campaign, sb, set, fail, loadAccount, loadExplore, authHeaders]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
