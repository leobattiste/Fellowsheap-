import type { ProfileDetails } from "./types";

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
