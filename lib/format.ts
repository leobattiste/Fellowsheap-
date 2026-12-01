export const relTime = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const diff = (+now - +d) / 864e5;
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (diff < 2) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "2-digit" });
};

/** Lightweight client-side screen; server-side moderation runs on insert (see supabase/functions). */
export function screenMessage(text: string): null | string {
  const t = text.toLowerCase();
  if (/\b(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(t) || /(cash ?app|venmo|zelle|paypal|whatsapp|telegram)/.test(t))
    return "Keep contact and payments on Fellowsheap. Off-platform payments aren't protected.";
  if (/(hook ?up|sexy|nudes|massage|overnight|girlfriend experience|\bgfe\b|date me)/.test(t))
    return "Fellowsheap is strictly platonic. Romantic or sexual requests break the community guidelines.";
  return null;
}
