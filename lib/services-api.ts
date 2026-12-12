"use client";
import { errText, getSupabase } from "./supabase";
import { isListedSub, type DeliveryType, type PricingType } from "./services";
import { fuzz } from "./geo";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export const DAY_LABEL: Record<Day, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
export const TIMES = ["morning", "afternoon", "evening"] as const;
export type TimeOfDay = (typeof TIMES)[number];
export const TIME_LABEL: Record<TimeOfDay, string> = { morning: "Mornings", afternoon: "Afternoons", evening: "Evenings" };

/** Hours on one day, 24-hour "HH:MM". */
export interface DayHours { from: string; to: string }
/** `days` lists the days offered; `hours` holds the times for each of them. `times` is from the older morning/afternoon format. */
export interface Availability { days: Day[]; times: TimeOfDay[]; hours?: Partial<Record<Day, DayHours>>; note?: string }

/** Half-hour steps from 6 AM to midnight. */
export const HOUR_OPTIONS: [string, string][] = Array.from({ length: 37 }, (_, i) => {
  const m = 360 + i * 30; const h = Math.floor(m / 60); const mm = m % 60;
  const v = `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  return [v, clock(v)];
});
export function clock(v: string) {
  const [h, m] = v.split(":").map(Number);
  const hr = h % 12 || 12;
  return `${hr}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 || h === 24 ? "AM" : "PM"}`;
}
export type ServiceStatus = "draft" | "review" | "active" | "paused" | "removed";

export interface ServiceStudent { id: string; name: string; username: string; avatarUrl: string | null; college: string | null; major: string | null; languages: string[] }
export interface Service {
  id: string;
  studentId: string;
  category: string;
  subcategory: string | null;
  title: string;
  description: string;
  delivery: DeliveryType[];
  pricing: PricingType;
  priceCents: number;
  city: string | null;
  state: string | null;
  radiusMiles: number | null;
  lat: number | null;
  lng: number | null;
  /** Miles from the searcher, when a location was given. */
  distanceMiles?: number | null;
  availability: Availability;
  /** URL name, unique per student. Set by the database from the title. */
  slug: string | null;
  status: ServiceStatus;
  /** Student says they hold a certification or license for this service (self-reported). Null when not asked. */
  certified: boolean | null;
  credential: string | null;
  createdAt: string;
  student: ServiceStudent | null;
  rating: number | null;
  reviews: number;
  jobs: number;
}
export interface ServiceReview { rating: number; body: string; createdAt: string; author: string }
export interface ServiceDetail extends Service { reviewList: ServiceReview[] }

export type ServiceInput = Pick<Service, "category" | "subcategory" | "title" | "description" | "delivery" | "pricing" | "priceCents" | "city" | "state" | "radiusMiles" | "lat" | "lng" | "availability" | "certified" | "credential">;

type Row = Record<string, unknown>;
const toService = (r: Row): Service => {
  const st = r.student as Row | null;
  const av = (r.availability as Partial<Availability>) ?? {};
  return {
    id: String(r.id), studentId: String(r.student_id), category: String(r.category), subcategory: (r.subcategory as string) ?? null,
    title: String(r.title), description: String(r.description ?? ""), delivery: (r.delivery as DeliveryType[]) ?? ["in_person"],
    pricing: (r.pricing as PricingType) ?? "hourly", priceCents: Number(r.price_cents ?? 0), city: (r.city as string) ?? null, state: (r.state as string) ?? null,
    radiusMiles: (r.radius_miles as number) ?? null, lat: r.lat == null ? null : Number(r.lat), lng: r.lng == null ? null : Number(r.lng),
    distanceMiles: r.distance_miles == null ? null : Number(r.distance_miles), availability: { days: av.days ?? [], times: av.times ?? [], hours: av.hours ?? {}, note: av.note ?? "" },
    certified: r.certified == null ? null : Boolean(r.certified), credential: (r.credential as string) ?? null, slug: (r.slug as string) ?? null, status: (r.status as ServiceStatus) ?? "active", createdAt: String(r.created_at ?? new Date().toISOString()),
    student: st ? { id: String(st.id), name: String(st.name ?? ""), username: String(st.username ?? ""), avatarUrl: (st.avatar_url as string) ?? null,
      college: (st.college as string) ?? null, major: (st.major as string) ?? null, languages: (st.languages as string[]) ?? [] } : null,
    rating: r.rating == null ? null : Number(r.rating), reviews: Number(r.reviews ?? 0), jobs: Number(r.jobs ?? 0),
  };
};

export const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "service";

/** Public URLs: /@username for profiles, /username/category/service-name for services. */
export const profileHref = (p: { username?: string | null; id: string }) => `/@${p.username || p.id}`;
export const serviceHref = (s: Pick<Service, "id" | "category" | "title" | "slug"> & { student?: { username?: string | null; id: string } | null }) => {
  const who = s.student?.username || s.student?.id;
  return who ? `/${who}/${s.category}/${s.slug || slugify(s.title)}` : `/service/${s.id}`;
};

export const priceLabel = (s: Pick<Service, "pricing" | "priceCents">) => {
  const d = s.priceCents / 100;
  const n = d % 1 === 0 ? `$${d}` : `$${d.toFixed(2)}`;
  return s.pricing === "hourly" ? `${n}/hr` : `${n}`;
};
export const availabilityLabel = (a: Availability) => {
  const hrs = a.hours ?? {};
  const withHours = a.days.filter((d) => hrs[d]);
  if (withHours.length) {
    const range = (d: Day) => `${clock(hrs[d]!.from)}–${clock(hrs[d]!.to)}`;
    const same = withHours.every((d) => range(d) === range(withHours[0]));
    const dayList = withHours.length === 7 ? "Every day" : withHours.length === 5 && !withHours.includes("sat") && !withHours.includes("sun") ? "Weekdays"
      : withHours.length === 2 && withHours.includes("sat") && withHours.includes("sun") ? "Weekends" : withHours.map((d) => DAY_LABEL[d]).join(", ");
    return same ? `${dayList}, ${range(withHours[0])}` : withHours.map((d) => `${DAY_LABEL[d]} ${range(d)}`).join(" · ");
  }
  const days = a.days.length === 7 ? "Every day" : a.days.length === 5 && !a.days.includes("sat") && !a.days.includes("sun") ? "Weekdays"
    : a.days.length === 2 && a.days.includes("sat") && a.days.includes("sun") ? "Weekends" : a.days.map((d) => DAY_LABEL[d]).join(", ");
  const times = a.times.length === 3 || a.times.length === 0 ? "" : a.times.map((t) => TIME_LABEL[t].toLowerCase()).join(" and ");
  return [days, times].filter(Boolean).join(", ") || "Ask for availability";
};

/* ---------- preview (demo) storage ---------- */
const KEY = "racs:services:v3";
const demoStudents: ServiceStudent[] = [
  { id: "u-nancy", name: "Nancy Jose", username: "nancy10", avatarUrl: null, college: "University of Central Florida", major: "Nursing", languages: ["English", "Spanish"] },
  { id: "u-jaylen", name: "Jaylen Brooks", username: "jaylen", avatarUrl: null, college: "Valencia College", major: "Computer Science", languages: ["English"] },
  { id: "u-amara", name: "Amara Okafor", username: "amara", avatarUrl: null, college: "Rollins College", major: "Studio Art", languages: ["English", "French"] },
];
const av = (days: Day[], times: TimeOfDay[]): Availability => ({ days, times, note: "" });
const seed = (): Service[] => {
  const base = { certified: null as boolean | null, credential: null as string | null, slug: null as string | null, status: "active" as ServiceStatus, radiusMiles: 15, rating: 4.9, reviews: 12, jobs: 31, createdAt: "2026-12-01T12:00:00Z" };
  const mk = (id: string, st: ServiceStudent, o: Partial<Service>): Service => ({ ...base, lat: 28.6, lng: -81.2, id, studentId: st.id, student: st, subcategory: null, description: "", delivery: ["in_person"], pricing: "hourly", priceCents: 2000, city: "Orlando", state: "FL", availability: av(["sat", "sun"], ["morning", "afternoon"]), category: "errands", title: "", ...o });
  const [n, j, a] = demoStudents;
  return [
    mk("s-1", n, { category: "moving", subcategory: "Moving assistance", title: "Dorm and apartment moving help", priceCents: 2500, description: "I can lift, pack and load. Bring a truck or I'll meet you there. Two-hour minimum for moves." }),
    mk("s-2", n, { category: "pets", subcategory: "Dog walking", title: "Dog walking near UCF", priceCents: 1800, availability: av(["mon", "tue", "wed", "thu", "fri"], ["morning", "evening"]), description: "Grew up with three dogs. Happy to walk, feed and send photos." }),
    mk("s-3", j, { lat: 28.54, lng: -81.38, category: "tech", subcategory: "Computer support", title: "Fix slow laptops and set up new ones", priceCents: 3000, delivery: ["in_person", "remote"], rating: 5, reviews: 8, jobs: 14, description: "Windows and Mac. Cleanup, backups, printer and Wi-Fi setup." }),
    mk("s-4", j, { category: "education", subcategory: "Academic tutoring", title: "Intro programming and math tutoring", priceCents: 2800, delivery: ["remote"], rating: 5, reviews: 8, jobs: 14, availability: av(["mon", "wed", "thu"], ["evening"]), description: "Python, Java, Calculus I and II. I explain, you do the work." }),
    mk("s-5", a, { category: "design", subcategory: "Brand identity", title: "Simple logos for small businesses", pricing: "fixed", priceCents: 12000, delivery: ["remote"], rating: 4.8, reviews: 5, jobs: 9, availability: av(["mon", "tue", "wed", "thu", "fri", "sat", "sun"], []), description: "Three directions, two rounds of changes, files for print and web." }),
    mk("s-6", a, { lat: 28.6, lng: -81.35, category: "companionship", subcategory: "Sightseeing & exploration", title: "Show you around Winter Park", priceCents: 2000, rating: 4.8, reviews: 5, jobs: 9, description: "Museums, the lakes and the best coffee. Public places, daytime." }),
  ];
};
const loadDemo = (): Service[] => {
  try { const s = localStorage.getItem(KEY); if (s) return (JSON.parse(s) as Service[]).map((x) => ({ ...x, slug: x.slug || slugify(x.title) })); } catch { /* ignore */ }
  const s = seed(); saveDemo(s); return s;
};
const saveDemo = (s: Service[]) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };

/* ---------- API ---------- */
export const milesBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 3958.8, r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
};

export async function browseServices(opts: { category?: string | null; studentId?: string | null; near?: { lat: number; lng: number } | null } = {}): Promise<Service[]> {
  const sb = getSupabase();
  if (!sb) return loadDemo().filter((s) => (opts.studentId ? s.studentId === opts.studentId : s.status === "active") && (!opts.category || s.category === opts.category))
    .map((s) => ({ ...s, distanceMiles: opts.near && s.lat != null && s.lng != null ? milesBetween(opts.near, { lat: s.lat, lng: s.lng }) : null }));
  if (opts.near && !opts.studentId) {
    const { data, error } = await sb.rpc("browse_services_near", { p_lat: opts.near.lat, p_lng: opts.near.lng, p_miles: null, p_category: opts.category ?? null });
    if (error) throw new Error(errText(error));
    return ((data as Row[]) ?? []).map(toService);
  }
  const { data, error } = await sb.rpc("browse_services", { p_category: opts.category ?? null, p_student: opts.studentId ?? null });
  if (error) throw new Error(errText(error));
  return ((data as Row[]) ?? []).map(toService);
}

export async function getService(id: string): Promise<ServiceDetail | null> {
  const sb = getSupabase();
  if (!sb) {
    const s = loadDemo().find((x) => x.id === id);
    return s ? { ...s, reviewList: s.reviews ? [{ rating: 5, body: "On time, friendly and careful. Would book again.", createdAt: "2026-12-05T15:00:00Z", author: "Leo" }] : [] } : null;
  }
  const { data, error } = await sb.rpc("service_detail", { p_id: id });
  if (error) throw new Error(errText(error));
  if (!data) return null;
  const r = data as Row;
  return { ...toService(r), reviewList: ((r.review_list as Row[]) ?? []).map((x) => ({ rating: Number(x.rating), body: String(x.body ?? ""), createdAt: String(x.created_at), author: String(x.author ?? "") })) };
}

/** Resolves /username/category/service-name to a service id. */
export async function serviceIdByPath(username: string, slug: string): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return loadDemo().find((s) => (s.student?.username === username || s.studentId === username) && (s.slug || slugify(s.title)) === slug)?.id ?? null;
  const { data, error } = await sb.rpc("service_id_by_path", { p_username: username, p_slug: slug });
  if (error) return null;
  return (data as string) ?? null;
}

/** Services with a subcategory the student added go to review; listed ones go live unless saved as a draft. */
export const statusFor = (category: string, subcategory: string | null, publish: boolean): ServiceStatus => (!publish ? "draft" : isListedSub(category, subcategory) ? "active" : "review");

export async function saveService(me: ServiceStudent, input: ServiceInput, opts: { id?: string; publish: boolean }): Promise<string> {
  const status = statusFor(input.category, input.subcategory, opts.publish);
  const row = {
    category: input.category, subcategory: input.subcategory, title: input.title.trim(), description: input.description.trim(),
    delivery: input.delivery, pricing: input.pricing, price_cents: input.priceCents, city: input.city?.trim() || null, state: input.state?.trim() || null,
    radius_miles: input.delivery.includes("in_person") ? input.radiusMiles : null,
    lat: input.delivery.includes("in_person") && input.lat != null ? fuzz(input.lat) : null, lng: input.delivery.includes("in_person") && input.lng != null ? fuzz(input.lng) : null, availability: input.availability, certified: input.certified, credential: input.certified ? input.credential?.trim() || null : null, status, updated_at: new Date().toISOString(),
  };
  const sb = getSupabase();
  if (!sb) {
    const all = loadDemo();
    const id = opts.id ?? `s-${Date.now()}`;
    const prev = all.find((s) => s.id === id);
    const next: Service = { ...(prev ?? { rating: null, reviews: 0, jobs: 0, createdAt: new Date().toISOString() }), ...input, slug: slugify(input.title), id, studentId: me.id, student: me, status } as Service;
    saveDemo(prev ? all.map((s) => (s.id === id ? next : s)) : [next, ...all]);
    return id;
  }
  if (opts.id) {
    const { error } = await sb.from("services").update(row).eq("id", opts.id);
    if (error) throw new Error(errText(error));
    return opts.id;
  }
  const { data, error } = await sb.from("services").insert({ ...row, student_id: me.id }).select("id").single();
  if (error) throw new Error(errText(error));
  return String(data.id);
}

export async function setServiceStatus(svc: Pick<Service, "id" | "category" | "subcategory">, want: "active" | "paused"): Promise<ServiceStatus> {
  const status: ServiceStatus = want === "active" && !isListedSub(svc.category, svc.subcategory) ? "review" : want;
  const sb = getSupabase();
  if (!sb) { saveDemo(loadDemo().map((s) => (s.id === svc.id ? { ...s, status } : s))); return status; }
  const { error } = await sb.from("services").update({ status, updated_at: new Date().toISOString() }).eq("id", svc.id);
  if (error) throw new Error(errText(error));
  return status;
}

export async function deleteService(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) { saveDemo(loadDemo().filter((s) => s.id !== id)); return; }
  const { error } = await sb.from("services").delete().eq("id", id);
  if (error?.code === "23503") {
    await sb.from("services").update({ status: "paused" }).eq("id", id);
    throw new Error("This service has bookings, so it was paused instead of deleted");
  }
  if (error) throw new Error(errText(error));
}
