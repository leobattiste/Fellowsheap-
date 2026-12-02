"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Fellow, MeetingType, ActivityId } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) client = createBrowserClient(url!, key!);
  return client;
}

export function hashTone(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) % 8;
}

/** Row shape returned by fellow_directory() and the listing in my_account(). */
export interface ListingRow {
  id: string;
  display_name?: string;
  age?: number | null;
  city?: string | null;
  state?: string | null;
  photo_url: string | null;
  gallery: string[] | null;
  about: string | null;
  languages: string[] | null;
  interests: string[] | null;
  activities: string[] | null;
  meeting_types: string[] | null;
  rate_in_person: number | string | null;
  rate_online: number | string | null;
  min_hours: number | null;
  notice_hours: number | null;
  travel_miles: number | null;
  boundaries: string | null;
  verified?: boolean;
  rating?: number | string | null;
  review_count?: number | null;
  created_at: string;
  available_days: number[] | null;
  start_hour: number | null;
  end_hour: number | null;
  approved?: boolean;
  hidden?: boolean;
}

export function rowToFellow(r: ListingRow): Fellow {
  return {
    id: r.id,
    displayName: r.display_name ?? "",
    age: r.age ?? 0,
    city: r.city ?? "Online",
    state: r.state ?? "",
    photoUrl: r.photo_url,
    gallery: r.gallery ?? [],
    tone: hashTone(r.id),
    about: r.about ?? "",
    languages: r.languages ?? [],
    interests: r.interests ?? [],
    activities: (r.activities ?? []) as ActivityId[],
    meeting: (r.meeting_types ?? []) as MeetingType[],
    rateInPerson: Number(r.rate_in_person ?? 0),
    rateOnline: Number(r.rate_online ?? 0),
    minHours: r.min_hours ?? 1,
    noticeHours: r.notice_hours ?? 12,
    travelMiles: r.travel_miles ?? 10,
    boundaries: r.boundaries ?? "",
    verified: Boolean(r.verified),
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    joined: r.created_at,
    availability: r.available_days ?? [],
    hours: [r.start_hour ?? 9, r.end_hour ?? 21],
    reviews: [],
    approved: r.approved,
    hidden: r.hidden,
  };
}

/** Turn a Postgres/Supabase error into a sentence for a toast. */
export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  return m.replace(/^.*?ERROR:\s*/, "").replace(/\s*\(SQLSTATE.*$/, "");
}

/** Resize an image in the browser before upload (max edge, JPEG). Falls back to the original file. */
export async function downscale(file: File, maxEdge = 1600, quality = 0.85): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej()), "image/jpeg", quality));
  } catch {
    return file;
  }
}
