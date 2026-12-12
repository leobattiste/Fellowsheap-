"use client";
import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Flag, Ban, Share, UserRound, Edit, Plus } from "@/components/hi";
import { useApp } from "@/lib/store";
import { Tabs, TabPanel } from "@/components/tabs";
import { Portrait, Button, Empty, Sheet } from "@/components/ui";
import { ReportSheet } from "@/components/report-sheet";
import type { PublicProfile } from "@/lib/types";
import { browseServices, priceLabel, profileHref, serviceHref, type Service } from "@/lib/services-api";
import { categoryOf } from "@/lib/services";
import { listGallery, addGalleryPhoto, setGalleryCaption, deleteGalleryPhoto, GALLERY_MAX, CAPTION_MAX, type GalleryPhoto } from "@/lib/gallery";
import { degreeLabel, yearLabel, locationLabel, linkText, safeHref } from "@/lib/profile-fields";

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const router = useRouter();
  const { loadProfile, me, hydrated, loading, requireAccount, setBlocked, showToast, signedIn, setFollow, following } = useApp();
  const [p, setP] = useState<PublicProfile | null | undefined>(undefined);
  const [tab, setTab] = useState<"services" | "gallery" | "about">("services");
  const [sheet, setSheet] = useState<null | "more" | "report">(null);

  useEffect(() => { if (hydrated && !loading) loadProfile(decodeURIComponent(username)).then(setP); }, [hydrated, loading, username, loadProfile, me.username, me.bio, me.avatarUrl, me.college, me.major, me.career, me.interests, me.links]);

  if (p === undefined) return <div className="grid h-[50vh] place-items-center text-subhead text-charcoal-60">Loading…</div>;
  if (p === null) return <Empty icon={<UserRound className="h-6 w-6" />} title="Profile not found" text="This person may have changed their username or isn't available." action={<Link href="/students"><Button variant="tinted">Find students</Button></Link>} />;

  const mine = p.id === me.id;
  const first = p.name.split(" ")[0];
  const iFollow = following.includes(p.id);
  const followers = p.followers - (p.iFollow ? 1 : 0) + (iFollow ? 1 : 0);
  const message = () => { if (!requireAccount()) return; router.push(`/messages/new?to=${p.id}&name=${encodeURIComponent(p.name)}`); };
  const share = async () => {
    const url = `${location.origin}${profileHref(p)}`;
    try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); showToast("Link copied"); } } catch {}
    setSheet(null);
  };

  return (
    <div className="pb-8">
      {/* Desktop: the profile is a header band across the page, services fill the grid below */}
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
        options={[{ value: "services", label: "Services" }, { value: "gallery", label: "Gallery" }, { value: "about", label: "About" }]} /></div>
      <TabPanel id="profile" value="about" selected={tab}><About p={p} mine={mine} /></TabPanel>
      <TabPanel id="profile" value="services" selected={tab}><ProfileServices studentId={p.id} mine={mine} /></TabPanel>
      <TabPanel id="profile" value="gallery" selected={tab}><Gallery userId={p.id} mine={mine} first={first} /></TabPanel>

      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={p.name} hideTitle detent="medium">
        <div className="flex flex-col px-2 pb-[calc(16px+var(--safe-bottom))] pt-2">
          <button onClick={share} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Share className="h-6 w-6" />Share profile</button>
          {!mine && signedIn && (
            <>
              <button onClick={() => setSheet("report")} className="flex min-h-[46px] items-center gap-3 px-4 py-3 text-left text-body text-forest"><Flag className="h-6 w-6" />Report {first}</button>
              <button onClick={async () => { setSheet(null); if (!requireAccount()) return; await setBlocked(p.id, true); showToast(`${first} blocked`); router.push("/students"); }}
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
  if (!p.bio && !filledSchool.length && !filledPersonal.length && !p.interests.length && !links.length) {
    return <p className="mt-6 px-4 text-subhead text-charcoal-60">{mine
      ? <><Link href="/profile/account" className="underline underline-offset-4">Add a bio, your school, interests and links</Link> so clients can get to know you.</>
      : "No profile details yet."}</p>;
  }
  const details = (rows: [string, string | null][]) => <dl className="space-y-5">{rows.map(([label, value]) => (
    <div key={label}><dt className="text-subhead font-normal text-charcoal-60">{label}</dt><dd className="mt-1 whitespace-pre-line text-body">{value}</dd></div>
  ))}</dl>;
  return <div className="mx-4 mt-6 space-y-7">
    {p.bio && <section aria-label="Bio"><h2 className="mb-4 text-headline">Bio</h2><p className="whitespace-pre-line text-body">{p.bio}</p></section>}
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
  if (items === null) return <div className="mt-6 grid gap-2.5 px-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1].map((i) => <div key={i} className="h-[98px] animate-pulse rounded-[20px] bg-cream-200" />)}</div>;
  if (!items.length) return <p className="mt-6 px-4 text-subhead text-charcoal-60">{mine ? <><Link href="/profile/services" className="underline underline-offset-4">Add a service</Link> so clients can book you.</> : "No services yet."}</p>;
  return <div className="mt-6 grid gap-2.5 px-4 md:grid-cols-2 xl:grid-cols-3">{items.map((s) => <ServiceRow key={s.id} s={s} />)}</div>;
}

/** Same card as on Students, without a photo: title, what it is, then price and where. */
function ServiceRow({ s }: { s: Service }) {
  const kind = [categoryOf(s.category)?.short, s.subcategory].filter(Boolean).join(" · ");
  const where = s.delivery.includes("in_person") && s.city ? [s.city, s.state].filter(Boolean).join(", ") : "";
  const place = [where, s.delivery.includes("remote") ? "Remote" : ""].filter(Boolean).join(" · ");
  return (
    <Link href={serviceHref(s)} className="pressable block min-w-0 rounded-[20px] border border-line p-4">
      <h3 className="line-clamp-2 text-headline font-semibold">{s.title}</h3>
      <p className="truncate text-body text-charcoal">{kind}</p>
      <p className="truncate text-subhead text-charcoal-60">{priceLabel(s)}{place ? ` · ${place}` : ""}</p>
    </Link>
  );
}

/** Photos the person shares, any subject, each with an optional caption. */
function Gallery({ userId, mine, first }: { userId: string; mine: boolean; first: string }) {
  const { uploadPhoto, showToast } = useApp();
  const [items, setItems] = useState<GalleryPhoto[] | null>(null);
  const [open, setOpen] = useState<GalleryPhoto | null>(null);
  const [draft, setDraft] = useState<{ url: string; caption: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { listGallery(userId).then(setItems); }, [userId]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    const url = await uploadPhoto(f);
    setBusy(false);
    if (url) setDraft({ url, caption: "" });
  };
  const post = async () => {
    if (!draft) return;
    setBusy(true);
    try { const g = await addGalleryPhoto(userId, draft.url, draft.caption); setItems((l) => [g, ...(l ?? [])]); setDraft(null); showToast("Added to your gallery"); }
    catch (e) { showToast((e as Error).message); } finally { setBusy(false); }
  };
  const saveCaption = async () => {
    if (!open) return;
    try { await setGalleryCaption(open.id, caption); const next = { ...open, caption: caption.trim() }; setItems((l) => l?.map((x) => (x.id === open.id ? next : x)) ?? null); setOpen(next); setEditing(false); }
    catch (e) { showToast((e as Error).message); }
  };
  const remove = async () => {
    if (!open) return;
    try { await deleteGalleryPhoto(open.id); setItems((l) => l?.filter((x) => x.id !== open.id) ?? null); setOpen(null); showToast("Photo deleted"); }
    catch (e) { showToast((e as Error).message); }
  };

  if (items === null) return <div className="mt-6 grid grid-cols-3 gap-1.5 px-4 lg:grid-cols-4">{[0, 1, 2].map((i) => <div key={i} className="aspect-square animate-pulse rounded-[12px] bg-cream-200" />)}</div>;
  if (!items.length && !mine) return <p className="mt-6 px-4 text-subhead text-charcoal-60">{first} hasn&apos;t shared any photos yet.</p>;
  const canAdd = mine && items.length < GALLERY_MAX;

  return (
    <>
      {mine && !items.length && <p className="mt-6 px-4 text-subhead text-charcoal-60">Share photos of your work, your campus or anything else. Captions are optional.</p>}
      <div className="mt-6 grid grid-cols-3 gap-1.5 px-4 lg:grid-cols-4">
        {canAdd && (
          <button type="button" onClick={() => file.current?.click()} disabled={busy} aria-label="Add a photo"
            className="pressable flex aspect-square flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-line text-subhead text-charcoal-60">
            <Plus className="h-6 w-6 text-charcoal" />{busy ? "Uploading…" : "Add photo"}
          </button>
        )}
        {items.map((g) => (
          <button key={g.id} type="button" onClick={() => { setOpen(g); setEditing(false); }} aria-label={g.caption || "Photo"} className="pressable aspect-square overflow-hidden rounded-[12px] bg-cream-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.url} alt={g.caption} loading="lazy" className="img-fade h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />

      <Sheet open={!!draft} onClose={() => setDraft(null)} title="New photo" detent="large">
        {draft && <div className="space-y-4 px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={draft.url} alt="" className="max-h-[50vh] w-full rounded-[20px] object-contain" />
          <label className="block"><span className="mb-1.5 block text-headline">Caption</span>
            <textarea value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value.slice(0, CAPTION_MAX) })} rows={3} placeholder="Optional"
              className="w-full resize-none rounded-[20px] border border-line p-4 text-body focus:outline-none" /></label>
          <Button className="w-full" disabled={busy} onClick={post}>{busy ? "Posting…" : "Post"}</Button>
        </div>}
      </Sheet>

      <Sheet open={!!open} onClose={() => setOpen(null)} title="Photo" hideTitle detent="large">
        {open && <div className="space-y-4 px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.url} alt={open.caption} className="max-h-[62vh] w-full rounded-[20px] object-contain" />
          {editing ? (
            <>
              <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, CAPTION_MAX))} rows={3} placeholder="Caption" aria-label="Caption"
                className="w-full resize-none rounded-[20px] border border-line p-4 text-body focus:outline-none" />
              <div className="flex gap-2"><Button variant="tinted" className="flex-1" onClick={() => setEditing(false)}>Cancel</Button><Button className="flex-1" onClick={saveCaption}>Save</Button></div>
            </>
          ) : (
            <>
              {open.caption && <p className="whitespace-pre-line text-body">{open.caption}</p>}
              <p className="text-subhead text-charcoal-60">{new Date(open.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>
              {mine && <div className="flex gap-2">
                <Button variant="tinted" className="flex-1" onClick={() => { setCaption(open.caption); setEditing(true); }}>{open.caption ? "Edit caption" : "Add caption"}</Button>
                <button type="button" onClick={remove} className="h-[46px] px-4 text-body text-[#D92D20]">Delete</button>
              </div>}
            </>
          )}
        </div>}
      </Sheet>
    </>
  );
}
