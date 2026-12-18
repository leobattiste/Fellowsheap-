import type { AcademicYear, Degree, ProfileDetails } from "./types";

export const DEGREES: [Degree, string][] = [["associate", "Associate"], ["bachelor", "Bachelor's"], ["master", "Master's"], ["doctorate", "Doctorate"]];
export const YEARS: [AcademicYear, string][] = [["freshman", "Freshman"], ["sophomore", "Sophomore"], ["junior", "Junior"], ["senior", "Senior"], ["graduate", "Graduate"]];

export const degreeLabel = (d: Degree | null) => DEGREES.find(([v]) => v === d)?.[1] ?? null;
export const yearLabel = (y: AcademicYear | null) => YEARS.find(([v]) => v === y)?.[1] ?? null;
export const locationLabel = (p: Pick<ProfileDetails, "city" | "state">) => [p.city, p.state].filter(Boolean).join(", ") || null;

/** Display text for a link: host + path without protocol or trailing slash. */
export const linkText = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
/** Only http(s) URLs are ever rendered as links. */
export const safeHref = (url: string | undefined) => {
  if (!url) return null;
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null; } catch { return null; }
};

/** Usernames that would clash with app pages (/username/category/service). Kept in sync with profiles_username_not_reserved. */
export const RESERVED_USERNAMES = new Set(["admin", "api", "bookings", "explore", "help", "legal", "messages", "notifications", "profile", "reset-password", "sentry-tunnel", "service", "sign-in", "students", "partners", "categories", "posts", "feed", "p", "u", "welcome", "settings", "about", "s", "search", "dashboard"]);
