"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Flag, Ban, Share, UserRound, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs, TabPanel } from "@/components/tabs";
import { Portrait, Button, Empty, Sheet } from "@/components/ui";
import { CampaignCard, CampaignRow, StatusPill } from "@/components/campaign-card";
import { ReportSheet } from "@/components/report-sheet";
import type { PublicProfile } from "@/lib/types";
import { ServiceCard } from "@/components/service-card";
import { browseServices, type Service } from "@/lib/services-api";
import { degreeLabel, yearLabel, locationLabel, linkText, safeHref } from "@/lib/profile-fields";

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const router = useRouter();
  const { loadProfile, me, hydrated, loading, requireAccount, setBlocked, showToast, signedIn, setFollow, following } = useApp();
  const [p, setP] = useState<PublicProfile | null | undefined>(undefined);
  const [tab, setTab] = useState<"services" | "about">("services");
  const [sheet, setSheet] = useState<null | "more" | "report">(null);

  useEffect(() => { if (hydrated && !loading) loadProfile(decodeURIComponent(username)).then(setP); }, [hydrated, loading, username, loadProfile, me.username, me.bio, me.avatarUrl, me.college, me.major, me.career, me.interests, me.links]);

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
          <h1 className="text-largetitle font-bold">{p.name}</h1>
        </div>
        {p.username && <p className="text-subhead text-charcoal-60">@{p.username}</p>}
        {p.bio && <p className="mt-3 whitespace-pre-line text-body">{p.bio}</p>}
        <div className="mt-4 flex gap-5 text-subhead">
          <span><b className="text-charcoal">{followers}</b> <span className="text-charcoal-60">{followers === 1 ? "follower" : "followers"}</span></span>
          <span><b className="text-charcoal">{p.following}</b> <span className="text-charcoal-60">following</span></span>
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

      <div className="mx-4 mt-6"><Tabs id="profile" label="Profile" value={tab} onChange={setTab}
        options={[{ value: "services", label: "Services" }, { value: "about", label: "About" }]} /></div>
      <TabPanel id="profile" value="about" selected={tab}><About p={p} mine={mine} /></TabPanel>
      <TabPanel id="profile" value="services" selected={tab}><ProfileServices studentId={p.id} mine={mine} /></TabPanel>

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

function About({ p, mine }: { p: PublicProfile; mine: boolean }) {
  const school: [string, string | null][] = [
    ["College or university", p.college], ["Major", p.major], ["Degree", degreeLabel(p.degree)],
    ["Academic year", yearLabel(p.academicYear)], ["Expected graduation", p.gradYear ? String(p.gradYear) : null],
  ];
  const personal: [string, string | null][] = [["Location", locationLabel(p)], ["Languages", p.languages.join(", ") || null], ["Career aspirations", p.career]];
  const links: [string, string][] = [];
  for (const [label, url] of [["LinkedIn", p.links.linkedin], ["Website", p.links.website], ["Portfolio", p.links.portfolio]] as const) {
    const href = safeHref(url); if (href) links.push([label, href]);
  }
  const filledSchool = school.filter(([, value]) => value);
  const filledPersonal = personal.filter(([, value]) => value);
  if (!filledSchool.length && !filledPersonal.length && !p.interests.length && !links.length) {
    return <p className="mt-6 px-4 text-subhead text-charcoal-60">{mine
      ? <><Link href="/profile/account" className="underline underline-offset-4">Add your school, interests and links</Link> so clients can get to know you.</>
      : "No profile details yet."}</p>;
  }
  const details = (rows: [string, string | null][]) => <dl className="space-y-5">{rows.map(([label, value]) => (
    <div key={label}><dt className="text-subhead font-normal text-charcoal-60">{label}</dt><dd className="mt-1 whitespace-pre-line text-body">{value}</dd></div>
  ))}</dl>;
  return <div className="mx-4 mt-6 space-y-7">
    {filledSchool.length > 0 && <section aria-label="School"><h2 className="mb-4 text-headline">School</h2>{details(filledSchool)}</section>}
    {(filledPersonal.length > 0 || p.interests.length > 0) && <section aria-label="About you">
      <h2 className="mb-4 text-headline">About you</h2>{filledPersonal.length > 0 && details(filledPersonal)}
      {p.interests.length > 0 && <div className={filledPersonal.length ? "mt-5" : undefined}>
        <h3 className="text-subhead font-normal text-charcoal-60">Interests</h3>
        <ul className="mt-2 flex flex-wrap gap-2">{p.interests.map(interest => <li key={interest} className="inline-flex h-9 items-center rounded-full border border-line px-3 text-subhead">{interest}</li>)}</ul>
      </div>}
    </section>}
    {links.length > 0 && <section aria-label="Links"><h2 className="mb-4 text-headline">Links</h2>
      <dl className="space-y-5">{links.map(([label, href]) => <div key={label}>
        <dt className="text-subhead font-normal text-charcoal-60">{label}</dt>
        <dd className="mt-1 text-body"><a href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-words underline underline-offset-4">{linkText(href)}</a></dd>
      </div>)}</dl>
    </section>}
  </div>;
}

function ProfileServices({ studentId, mine }: { studentId: string; mine: boolean }) {
  const [items, setItems] = useState<Service[] | null>(null);
  useEffect(() => { browseServices({ studentId }).then((l) => setItems(l.filter((x) => x.status === "active"))).catch(() => setItems([])); }, [studentId]);
  if (items === null) return <div className="mt-6 grid gap-2.5 px-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-[20px] bg-cream-200" />)}</div>;
  if (!items.length) return <p className="mt-6 px-4 text-subhead text-charcoal-60">{mine ? <><Link href="/profile/services" className="underline underline-offset-4">Add a service</Link> so clients can book you.</> : "No services yet."}</p>;
  return <div className="mt-6 grid gap-2.5 px-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((s) => <ServiceCard key={s.id} s={s} hideStudent />)}</div>;
}
