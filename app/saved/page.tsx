"use client";
import Link from "next/link";
import { Heart } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Empty, Button } from "@/components/ui";
import { CampaignCard } from "@/components/campaign-card";

export default function Saved() {
  const { saved, campaign, signedIn } = useApp();
  const list = saved.map(campaign).filter((c): c is NonNullable<typeof c> => Boolean(c));
  return (
    <>
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Bookmarks</h1><p className="mt-1 text-body text-charcoal-60">Campaigns you saved to come back to.</p></div>
      {list.length ? (
        <div className="mt-3 grid gap-[10px] px-4 pb-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => <CampaignCard key={c.id} c={c} />)}
        </div>
      ) : (
        <Empty icon={<Heart className="h-6 w-6" />} title="No bookmarks yet"
          text={signedIn ? "Open the ⋯ menu on any campaign and choose Bookmark campaign." : "Sign in to bookmark campaigns and come back to them later."}
          action={signedIn ? <Link href="/explore"><Button variant="tinted">Find campaigns</Button></Link> : <Link href="/sign-in"><Button variant="tinted">Sign in</Button></Link>} />
      )}
    </>
  );
}
