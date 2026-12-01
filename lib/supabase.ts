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

/** Row shape of the public.fellow_directory view (see supabase/migrations). */
interface DirectoryRow {
  id: string;
  display_name: string;
  age: number | null;
  city: string | null;
  state: string | null;
  photo_url: string | null;
  about: string | null;
  languages: string[] | null;
  interests: string[] | null;
  activities: string[] | null;
  meeting_types: string[] | null;
  rate_in_person: number | null;
  rate_online: number | null;
  min_hours: number | null;
  notice_hours: number | null;
  travel_miles: number | null;
  boundaries: string | null;
  verified: boolean;
  rating: number | null;
  review_count: number | null;
  created_at: string;
  available_days: number[] | null;
  start_hour: number | null;
  end_hour: number | null;
}

function hashTone(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h) % 8;
}

export function rowToFellow(r: DirectoryRow): Fellow {
  return {
    id: r.id,
    displayName: r.display_name,
    age: r.age ?? 0,
    city: r.city ?? "Online",
    state: r.state ?? "",
    photoUrl: r.photo_url,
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
    verified: r.verified,
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    joined: r.created_at,
    availability: r.available_days ?? [],
    hours: [r.start_hour ?? 9, r.end_hour ?? 21],
    reviews: [],
  };
}

export async function fetchFellows(): Promise<Fellow[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.from("fellow_directory").select("*").limit(200);
  if (error || !data) return null;
  return (data as DirectoryRow[]).map(rowToFellow);
}
