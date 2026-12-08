import type { Metadata } from "next";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fellowsheap.vercel.app";

type Row = { title?: string; description?: string; cover_url?: string | null; goal_cents?: number; raised_cents?: number; student?: { name?: string } };

/** Link previews (iMessage, WhatsApp, Instagram, X) show the cover, title and progress. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!URL_ || !KEY || !/^[0-9a-f-]{36}$/i.test(id)) return { title: "Fellowsheap" };
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/campaign_detail`, {
      method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_id: id }), next: { revalidate: 300 },
    });
    const c = (await res.json()) as Row | null;
    if (!res.ok || !c?.title) return { title: "Fellowsheap" };
    const money = (n = 0) => `$${Math.round(n / 100).toLocaleString("en-US")}`;
    const name = c.student?.name?.split(" ")[0] ?? "A student";
    const text = (c.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const description = `${money(c.raised_cents)} raised of ${money(c.goal_cents)}. ${name} is raising money on Fellowsheap. ${text}`.slice(0, 200);
    const image = c.cover_url?.replace(/#.*$/, "");
    const url = `${SITE}/campaign/${id}`;
    return {
      title: `${c.title} · Fellowsheap`,
      description,
      alternates: { canonical: url },
      openGraph: { title: c.title, description, url, siteName: "Fellowsheap", type: "website", images: image ? [{ url: image, width: 1200, height: 1200, alt: c.title }] : undefined },
      twitter: { card: image ? "summary_large_image" : "summary", title: c.title, description, images: image ? [image] : undefined },
    };
  } catch { return { title: "Fellowsheap" }; }
}

export default function CampaignLayout({ children }: { children: React.ReactNode }) {
  return children;
}
