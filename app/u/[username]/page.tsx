"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Flag, Ban, Share, UserRound, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Portrait, Button, Empty, Sheet } from "@/components/ui";
import { CampaignCard, CampaignRow, StatusPill } from "@/components/campaign-card";
import { ReportSheet } from "@/components/report-sheet";
import type { PublicProfile } from "@/lib/types";

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const router = useRouter();
  const { loadProfile, me, hydrated, loading, requireAccount, setBlocked, showToast, signedIn, setFollow, following } = useApp();
  const [p, setP] = useState<PublicProfile | null | undefined>(undefined);
  const [sheet, setSheet] = useState<null | "more" | "report">(null);

  useEffect(() => { if (hydrated && !loading) loadProfile(decodeURIComponent(username)).then(setP); }, [hydrated, loading, username, loadProfile, me.username, me.bio, me.avatarUrl]);

  if (p === undefined) return <div className="grid h-[50vh] place-items-center text-subhead text-charcoal-60">Loading…</div>;
  if (p === null) return <Empty icon={<UserRound className="h-6 w-6" />} title="Profile not found" text="This person may have changed their username or isn't available." action={<Link href="/explore"><Button variant="tinted">Explore campaigns</Button></Link>} />;

  const mine = p.id === me.id;
  const first = p.name.split(" ")[0];
  const iFollow = following.includes(p.id);
  const followers = p.followers - (p.iFollow ? 1 : 0) + (iFollow ? 1 : 0);
  const message = () => { if (!requireAccount()) return; router.push(`/messages/new?to=${p.id}&name=${encodeURIComponent(p.name)}`); };
  const share = async () => {
    const url = `${location.origin}/u/${p.username ?? p.id}`;
    try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); showToast("Link copied"); } } catch {}
    setSheet(null);
  };

  return (
    <div className="pb-8">
      {/* Desktop: the profile is a header band across the page, campaigns fill the grid below */}
      <div className="lg:mx-4 lg:flex lg:items-center lg:gap-10 lg:border-b lg:border-line lg:pb-8">
      <div className="px-4 pt-1 lg:flex lg:flex-1 lg:items-center lg:gap-7 lg:px-0">
        <div className="h-[104px] w-[104px] shrink-0 -rotate-[4deg] overflow-hidden rounded-[22%] lg:h-[128px] lg:w-[128px]">
          <Portrait person={p} className="h-full w-full" initialsClass="text-[36px]" />
        </div>
        <div className="min-w-0 lg:max-w-[560px]">
        <div className="mt-4 flex items-center gap-1.5 lg:mt-0">
          <h1 className="text-[28px] font-bold leading-tight lg:text-[32px]">{p.name}</h1>
        </div>
        {p.username && <p className="text-subhead text-charcoal-60">@{p.username}</p>}
        {p.bio && <p className="mt-3 whitespace-pre-line text-body">{p.bio}</p>}
        <div className="mt-4 flex gap-5 text-subhead">
          <span><b className="text-charcoal">{followers}</b> <span className="text-charcoal-60">{followers === 1 ? "follower" : "followers"}</span></span>
          <span><b className="text-charcoal">{p.following}</b> <span className="text-charcoal-60">following</span></span>
          <span><b className="text-charcoal">{p.supported}</b> <span className="text-charcoal-60">supported</span></span>
        </div>
        </div>
      </div>

      <div className="mt-4 flex gap-2 px-4 lg:mt-0 lg:w-[380px] lg:shrink-0 lg:px-0">
        {mine ? (
          <Link href="/profile/account" className="flex-1"><Button variant="tinted" className="w-full"><Edit className="h-6 w-6" />Edit profile</Button></Link>
        ) : (
          <>
            <Button variant={iFollow ? "tinted" : "filled"} className="flex-1 transition-colors duration-300 ease-ios" onClick={() => setFollow(p.id, !iFollow)}>{iFollow ? "Following" : "Follow"}</Button>
            <Button variant="tinted" className="flex-1" onClick={message} disabled={!p.allowRequests}>{p.allowRequests ? "Message" : "No messages"}</Button>
          </>
        )}
        <button onClick={() => setSheet("more")} aria-label="More" className="pressable grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line text-forest">
          <MoreHorizontal className="h-6 w-6" />
        </button>
      </div>
      </div>

      {(p.campaigns.length > 0 || mine) && (
        <section className="mt-7 px-4 lg:mt-8">
          <h2 className="mb-2.5 text-title3 font-semibold">Campaigns</h2>
          <div className="flex flex-col gap-2.5 lg:hidden">
            {p.campaigns.map((c) => (
              <CampaignRow key={c.id} c={c} right={c.status !== "active" ? <StatusPill status={c.status} /> : undefined} />
            ))}
          </div>
          <div className="hidden gap-[10px] lg:grid lg:grid-cols-3 xl:grid-cols-4">
            {p.campaigns.map((c) => (
              <div key={c.id} className="relative">
                <CampaignCard c={c} />
                {c.status !== "active" && <StatusPill status={c.status} className="absolute left-7 top-7 bg-cream" />}
              </div>
            ))}
          </div>
          <div>
            {!p.campaigns.length && <p className="text-subhead text-charcoal-60">{me.student ? "You don't have a campaign yet." : "Verify your student status on Fundraise to start a campaign."}</p>}
          </div>
        </section>
      )}

      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={p.name} hideTitle detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          <button onClick={share} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Share className="h-6 w-6" />Share profile</button>
          {!mine && signedIn && (
            <>
              <button onClick={() => setSheet("report")} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Flag className="h-6 w-6" />Report {first}</button>
              <button onClick={async () => { setSheet(null); if (!requireAccount()) return; await setBlocked(p.id, true); showToast(`${first} blocked`); router.push("/explore"); }}
                className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-[#D92D20]"><Ban className="h-6 w-6" />Block {first}</button>
            </>
          )}
        </div>
      </Sheet>
      <ReportSheet open={sheet === "report"} onClose={() => setSheet(null)} name={first} subjectId={p.id} />
    </div>
  );
}
