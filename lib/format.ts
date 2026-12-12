export const relTime = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const diff = (+now - +d) / 864e5;
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (diff < 2) return "Yesterday";
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "2-digit" });
};

/** Client-side hint shown while typing. The server also flags these messages on send. */
export function screenMessage(text: string): null | string {
  const t = text.toLowerCase();
  if (/\b(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(t) || /(cash ?app|venmo|zelle|paypal|apple ?pay|whatsapp|telegram)/.test(t))
    return "Keep bookings, payments and contact on Rent a College Student. Money sent outside the platform isn't protected, and asking for it can get an account removed.";
  if (/(hook ?up|sexy|nudes|sugar|date me|send (me )?(pics|photos))/.test(t))
    return "Messages must stay respectful. Romantic or sexual requests break the community guidelines.";
  return null;
}

export const dollars = (cents: number) => {
  const d = cents / 100;
  return `$${d.toLocaleString("en-US", { minimumFractionDigits: d % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};
