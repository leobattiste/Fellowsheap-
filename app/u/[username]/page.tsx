"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Flag, Ban, Share, UserRound, Edit } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs, TabPanel } from "@/components/tabs";
import { Portrait, Button, Empty, Sheet } from "@/components/ui";
import { ReportSheet } from "@/components/report-sheet";
import type { PublicProfile } from "@/lib/types";
import { profileHref } from "@/lib/links";
import { getCompanion, type CompanionDetail } from "@/lib/companions";
import { CompanionTab, BookingSheet } from "@/components/companion-view";
import { EditProfileSheet } from "@/components/edit-profile-sheet";
import { listFeed, type Post } from "@/lib/posts";
import { PostComposer } from "@/components/post-composer";
import { degreeLabel, yearLabel, locationLabel, linkText, safeHref } from "@/lib/profile-fields";

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const router = useRouter();
  const { loadProfile, me, hydrated, loading, requireAccount, setBlocked, showToast, signedIn, setFollow, following } = useApp();
  const [p, setP] = useState<PublicProfile | null | undefined>(undefined);
  const [tab, setTab] = useState<"activities" | "feed" | "about">("activities");
  const [companion, setCompanion] = useState<CompanionDetail | null | undefined>(undefined);
  const [booking, setBooking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState<null | "more" | "report">(null);

  useEffect(() => { if (p) getCompanion(p.id).then((c) => { setCompanion(c); if (!c) setTab((t) => (t === "activities" ? "feed" : t)); }).catch(() => setCompanion(null)); }, [p]);
  useEffect(() => { if (hydrated && !loading) loadProfile(decodeURIComponent(username)).then(setP); }, [hydrated, loading, username, loadProfile, me.username, me.bio, me.avatarUrl, me.college, me.major, me.career, me.interests, me.links]);

  if (p === undefined || (p && companion === undefined)) return <div className="grid h-[50vh] place-items-center text-subhead text-charcoal-60">Loading…</div>;
  if (p === null) return <Empty icon={<UserRound className="h-6 w-6" />} title="Profile not found" text="This person may have changed their username or isn't available." action={<Link href="/partners"><Button variant="tinted">Find a partner</Button></Link>} />;

  const mine = p.id === me.id;
  const first = p.name.split(" ")[0];
  const iFollow = following.includes(p.id);
  const message = () => { if (!requireAccount()) return; router.push(`/messages/new?to=${p.id}&name=${encodeURIComponent(p.name)}`); };
  const share = async () => {
    const url = `${location.origin}${profileHref(p)}`;
    try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); showToast("Link copied"); } } catch {}
    setSheet(null);
  };

  return (
    <div className="pb-8">
      {/* Desktop: the profile is a header band across the page, tabs fill the space below */}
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
        </div>
      </div>

      <div className="mt-4 flex gap-2 px-4 lg:mt-0 lg:w-[380px] lg:shrink-0 lg:px-0">
        {mine ? (
          <Button variant="tinted" className="w-full flex-1" onClick={() => setEditing(true)}><Edit className="h-6 w-6" />Edit profile</Button>
        ) : (
          <>
            {companion?.status === "active" && <Button className="flex-1" onClick={() => setBooking(true)}>Book</Button>}
            <Button variant={iFollow || companion?.status === "active" ? "tinted" : "filled"} className="flex-1 transition-colors duration-300 ease-ios" onClick={() => setFollow(p.id, !iFollow)}>{iFollow ? "Following" : "Follow"}</Button>
            <Button variant="tinted" className="flex-1" onClick={message} disabled={!p.allowRequests}>{p.allowRequests ? "Message" : "No messages"}</Button>
          </>
        )}
        <button onClick={() => setSheet("more")} aria-label="More" className="pressable grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-line text-forest">
          <MoreHorizontal className="h-6 w-6" />
        </button>
      </div>
      </div>

      <div className="mx-4 mt-6"><Tabs id="profile" label="Profile" value={tab} onChange={setTab}
        options={[...(companion ? [{ value: "activities" as const, label: "Training" }] : []), { value: "feed" as const, label: "Posts" }, { value: "about" as const, label: "About" }]} /></div>
      <TabPanel id="profile" value="about" selected={tab}><About p={p} mine={mine} /></TabPanel>
      {mine && <EditProfileSheet open={editing} onClose={() => setEditing(false)} />}
      {companion && <TabPanel id="profile" value="activities" selected={tab}><CompanionTab c={companion} mine={mine} onBook={() => { if (requireAccount()) setBooking(true); }} /></TabPanel>}
      {companion && !mine && <BookingSheet c={companion} open={booking} onClose={() => setBooking(false)} />}
      <TabPanel id="profile" value="feed" selected={tab}><ProfileFeed userId={p.id} mine={mine} first={first} canPost={mine && me.student} /></TabPanel>

      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={p.name} hideTitle detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          <button onClick={share} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Share className="h-6 w-6" />Share profile</button>
          {!mine && signedIn && (
            <>
              <button onClick={() => setSheet("report")} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Flag className="h-6 w-6" />Report {first}</button>
              <button onClick={async () => { setSheet(null); if (!requireAccount()) return; await setBlocked(p.id, true); showToast(`${first} blocked`); router.push("/partners"); }}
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
  if (!p.bio && !filledSchool.length && !filledPersonal.length && !p.interests.length && !links.length && !p.limited) {
    return <p className="mt-6 px-4 text-subhead text-charcoal-60">{mine
      ? <><Link href="/profile?edit=1" className="underline underline-offset-4">Add a bio, your school, interests and links</Link> so clients can get to know you.</>
      : "No profile details yet."}</p>;
  }
  const details = (rows: [string, string | null][]) => <dl className="space-y-5">{rows.map(([label, value]) => (
    <div key={label}><dt className="text-subhead font-normal text-charcoal-60">{label}</dt><dd className="mt-1 whitespace-pre-line text-body">{value}</dd></div>
  ))}</dl>;
  return <div className="mx-4 mt-6 space-y-7">
    {p.bio && <section aria-label="Bio"><h2 className="mb-4 text-headline">Bio</h2><p className="whitespace-pre-line text-body">{p.bio}</p></section>}
    {filledSchool.length > 0 && <section aria-label="School"><h2 className="mb-4 text-headline">School</h2>{details(filledSchool)}</section>}
    {filledPersonal.length > 0 && <section aria-label="About you">
      <h2 className="mb-4 text-headline">About you</h2>{details(filledPersonal)}
    </section>}
    {p.interests.length > 0 && <section aria-label="Interests">
      <h2 className="mb-4 text-headline">Interests</h2>
      <ul className="flex flex-wrap gap-2">{p.interests.map((x) => <li key={x} className="inline-flex h-9 items-center rounded-full border border-line px-3 text-subhead">{x}</li>)}</ul>
    </section>}
    {p.limited && <p className="text-subhead text-charcoal-60">{p.name.split(" ")[0]} keeps the rest of their profile private. It shows once you&apos;ve messaged or booked with them.</p>}
    {links.length > 0 && <section aria-label="Links"><h2 className="mb-4 text-headline">Links</h2>
      <dl className="space-y-5">{links.map(([label, href]) => <div key={label}>
        <dt className="text-subhead font-normal text-charcoal-60">{label}</dt>
        <dd className="mt-1 text-body"><a href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-words underline underline-offset-4">{linkText(href)}</a></dd>
      </div>)}</dl>
    </section>}
  </div>;
}


/** A partner's posts as a 3-column grid; each opens the post. Partners can post from here. */
function ProfileFeed({ userId, mine, first, canPost }: { userId: string; mine: boolean; first: string; canPost: boolean }) {
  const [items, setItems] = useState<Post[] | null>(null);
  const [compose, setCompose] = useState(false);
  const load = useCallback(() => { listFeed("author", userId).then(setItems).catch(() => setItems([])); }, [userId]);
  useEffect(() => { load(); }, [load]);
  if (!items) return <div className="mt-4 grid grid-cols-3 gap-0.5 px-4">{[0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] animate-pulse bg-cream-200" />)}</div>;
  return (
    <div className="mt-4">
      {mine && canPost && <div className="px-4 pb-3"><Button variant="tinted" className="w-full" onClick={() => setCompose(true)}>New post</Button></div>}
      {items.length === 0 ? (
        <p className="px-4 text-subhead text-charcoal-60">{mine ? (canPost ? "Share your first workout photo." : "Only approved partners can post.") : `${first} hasn't posted yet.`}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-0.5 px-4">
          {items.map((p) => (
            <li key={p.id}>
              <Link href={`/p/${p.id}`} className="relative block aspect-[4/5] overflow-hidden bg-cream-200" aria-label={p.caption ? p.caption.slice(0, 80) : `Post by ${first}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photos[0]} alt="" className="h-full w-full object-cover" loading="lazy" />
                {p.photos.length > 1 && <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 px-1.5 text-[11px] leading-[18px] text-white">{p.photos.length}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {mine && <PostComposer open={compose} onClose={() => setCompose(false)} onPosted={load} />}
    </div>
  );
}
