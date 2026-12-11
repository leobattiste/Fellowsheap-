"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Camera, X } from "@/components/hi";
import type { ProfileDetails, Degree, AcademicYear } from "@/lib/types";
import { DEGREES, YEARS } from "@/lib/profile-fields";
import { useApp, cleanLinks } from "@/lib/store";
import { NavBar, Group, Row, Switch, Avatar, Button } from "@/components/ui";
import { VerifySheet } from "@/components/verify-sheet";

export default function EditProfilePage() {
  return <Suspense><EditProfile /></Suspense>;
}

function EditProfile() {
  const params = useSearchParams();
  const setup = params.get("setup") === "1";
  const isStudent = params.get("student") === "1";
  const { me, updateProfile, uploadPhoto, showToast, signedIn, loading } = useApp();
  const router = useRouter();
  useEffect(() => { if (!loading && !signedIn) router.replace("/sign-in"); }, [signedIn, loading, router]);
  const [name, setName] = useState(me.name);
  const [username, setUsername] = useState(me.username ?? "");
  const [bio, setBio] = useState(me.bio);
  const [college, setCollege] = useState(me.college ?? "");
  const [avatar, setAvatar] = useState(me.avatarUrl);
  const pick = (): ProfileDetails => ({ major: me.major, degree: me.degree, academicYear: me.academicYear, gradYear: me.gradYear, city: me.city, state: me.state, career: me.career, interests: me.interests, links: me.links });
  const [det, setDet] = useState<ProfileDetails>(pick);
  const [interest, setInterest] = useState("");
  const upd = (p: Partial<ProfileDetails>) => setDet((d) => ({ ...d, ...p }));
  const detKey = JSON.stringify(pick());
  const [busy, setBusy] = useState(false);
  const [verify, setVerify] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { setName(me.name); setUsername(me.username ?? ""); setBio(me.bio); setCollege(me.college ?? ""); setAvatar(me.avatarUrl); setDet(pick()); }, [me.name, me.username, me.bio, me.college, me.avatarUrl, detKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const userOk = !username || /^[a-z0-9_]{3,20}$/.test(username);
  const dirty = name !== me.name || username !== (me.username ?? "") || bio !== me.bio || college !== (me.college ?? "") || avatar !== me.avatarUrl || JSON.stringify(det) !== detKey;

  const save = async () => {
    if (!userOk) { showToast("Usernames are 3 to 20 lowercase letters, numbers or _"); return; }
    if (!name.trim()) { showToast("Add your name"); return; }
    if (setup && !username) { showToast("Choose a username"); return; }
    const kept = cleanLinks(det.links);
    const bad = (["linkedin", "website", "portfolio"] as const).find((k) => det.links[k]?.trim() && !kept[k]);
    if (bad) { showToast(`Check your ${bad === "linkedin" ? "LinkedIn" : bad === "website" ? "website" : "portfolio"} link`); return; }
    setBusy(true);
    const ok = await updateProfile({ name: name.trim(), username: username || null, bio, college: college.trim() || null, avatarUrl: avatar, ...det });
    setBusy(false);
    if (!ok) return;
    if (setup) { showToast("You're all set"); router.replace(isStudent ? "/fundraise" : "/explore"); } else showToast("Profile saved");
  };

  return (
    <>
      <NavBar small title={setup ? "Set up your profile" : "Edit profile"}
        right={setup ? undefined : <Button disabled={!dirty || busy} onClick={save} className="px-6">{busy ? "Saving…" : "Save"}</Button>} />
      <VerifySheet open={verify} onClose={() => setVerify(false)} email={/\.edu$/i.test(me.email) ? me.email : undefined} />
      {setup && me.student && <p className="px-4 pb-2 text-subhead font-semibold">Your school email is verified. You can start a campaign anytime.</p>}
      {setup && isStudent && !me.student && <button onClick={() => setVerify(true)} className="px-4 pb-2 text-left text-subhead text-forest underline underline-offset-4">Verify your school email now</button>}
      {setup && <p className="px-4 pb-3 text-subhead text-charcoal-60">Add your name and a username so people know who they&apos;re supporting or talking with. You can change these anytime.</p>}
      <div className="flex flex-col items-center pt-2">
        <button onClick={() => file.current?.click()} className="relative" aria-label="Change profile photo">
          <Avatar person={{ id: me.id || "me", name: name || "?", avatarUrl: avatar }} size={96} />
          <span className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border border-line bg-cream"><Camera className="h-5 w-5" /></span>
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const url = await uploadPhoto(f); if (url) setAvatar(url); } }} />
        {avatar && <button onClick={() => setAvatar(null)} className="mt-2 text-subhead text-charcoal-60 underline underline-offset-4">Remove photo</button>}
      </div>

      <Group header="Profile" footer="Your name, username, photo and bio are public. Your school email is never shown.">
        <Field label="Name" value={name} onChange={(v) => setName(v.slice(0, 60))} />
        <Field label="Username" value={username} onChange={(v) => setUsername(v.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))} prefix="@" />
        {!userOk && <p className="px-4 text-footnote text-[#D92D20]">At least 3 characters: letters, numbers or _</p>}
        <label className="block rounded-[20px] border border-line p-4">
          <span className="text-body">Bio</span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, 500))} rows={4} placeholder="A little about you"
            className="mt-1 w-full resize-none bg-transparent text-body text-charcoal-60 outline-none focus:text-charcoal" />
          <span className="block text-right text-caption text-charcoal-60">{bio.length}/500</span>
        </label>
      </Group>

      {setup ? (
        <div className="px-4 pt-6">
          <Button className="w-full" onClick={save} disabled={busy}>{busy ? "Saving…" : "Continue"}</Button>
          <button onClick={() => router.replace(isStudent ? "/fundraise" : "/explore")} className="mt-2 h-[46px] w-full text-body text-charcoal-60">Skip for now</button>
        </div>
      ) : (<>
      <Group header="School">
        <Field label="College" value={college} onChange={(v) => setCollege(v.slice(0, 100))} placeholder="University of Central Florida" />
        <Field label="Major" value={det.major ?? ""} onChange={(v) => upd({ major: v.slice(0, 80) })} placeholder="Nursing" />
        <Select label="Degree" value={det.degree ?? ""} onChange={(v) => upd({ degree: (v || null) as Degree | null })} options={DEGREES} />
        <Select label="Year" value={det.academicYear ?? ""} onChange={(v) => upd({ academicYear: (v || null) as AcademicYear | null })} options={YEARS} />
        <Select label="Graduating" value={det.gradYear ? String(det.gradYear) : ""} onChange={(v) => upd({ gradYear: v ? Number(v) : null })}
          options={Array.from({ length: 9 }, (_, i) => { const y = String(new Date().getFullYear() - 1 + i); return [y, y] as [string, string]; })} />
      </Group>

      <Group header="About you">
        <Field label="City" value={det.city ?? ""} onChange={(v) => upd({ city: v.slice(0, 60) })} placeholder="Orlando" />
        <Field label="State" value={det.state ?? ""} onChange={(v) => upd({ state: v.slice(0, 40) })} placeholder="Florida" />
        <label className="block rounded-[20px] border border-line p-4">
          <span className="text-body">Career aspirations</span>
          <textarea value={det.career ?? ""} onChange={(e) => upd({ career: e.target.value.slice(0, 200) })} rows={2} placeholder="What you hope to do after college"
            className="mt-1 w-full resize-none bg-transparent text-body text-charcoal-60 outline-none focus:text-charcoal" />
        </label>
        <div className="rounded-[20px] border border-line p-4">
          <label htmlFor="interest" className="text-body">Interests</label>
          {det.interests.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{det.interests.map((t) => (
            <span key={t} className="inline-flex h-9 items-center gap-1 rounded-full border border-line pl-3 pr-1.5 text-subhead">{t}
              <button type="button" aria-label={`Remove ${t}`} onClick={() => upd({ interests: det.interests.filter((x) => x !== t) })} className="grid h-7 w-7 place-items-center text-charcoal-60"><X className="h-4 w-4" /></button></span>))}</div>}
          {det.interests.length < 10 && <input id="interest" value={interest} onChange={(e) => setInterest(e.target.value.slice(0, 30))} placeholder="Type one and press Enter"
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); const t = interest.trim(); if (t && !det.interests.includes(t)) upd({ interests: [...det.interests, t] }); setInterest(""); } }}
            className="mt-2 w-full bg-transparent text-body text-charcoal-60 placeholder:text-charcoal/40 focus:text-charcoal focus:outline-none" />}
        </div>
      </Group>

      <Group header="Links" footer="Everything in School, About you and Links shows on your public profile. Leave anything blank to hide it.">
        <Field label="LinkedIn" value={det.links.linkedin ?? ""} onChange={(v) => upd({ links: { ...det.links, linkedin: v.slice(0, 200) } })} placeholder="linkedin.com/in/you" />
        <Field label="Website" value={det.links.website ?? ""} onChange={(v) => upd({ links: { ...det.links, website: v.slice(0, 200) } })} placeholder="yoursite.com" />
        <Field label="Portfolio" value={det.links.portfolio ?? ""} onChange={(v) => upd({ links: { ...det.links, portfolio: v.slice(0, 200) } })} placeholder="behance.net/you" />
      </Group>

      <Group header="Messages" footer="When off, people you haven't talked with can't send you new message requests.">
        <Row label="Allow message requests" right={<Switch label="Allow message requests" checked={me.allowRequests}
          onChange={async (v) => { if (await updateProfile({ allowRequests: v })) showToast(v ? "Message requests on" : "Message requests off"); }} />} />
      </Group>

      <Group header="Sign-in">
        <Row label="Email" detail={me.email || "Not set"} />
        <Row label="Change password" href="/profile/password" />
      </Group>
      </>)}
    </>
  );
}

function Field({ label, value, onChange, prefix, placeholder }: { label: string; value: string; onChange: (v: string) => void; prefix?: string; placeholder?: string }) {
  return (
    <label className="row-card flex min-h-[46px] items-center gap-3 rounded-full border border-line p-4">
      <span className="w-24 text-body">{label}</span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-0.5">
        {prefix && <span className="text-body text-charcoal-60">{prefix}</span>}
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-right text-body text-charcoal-60 placeholder:text-charcoal/40 focus:text-charcoal focus:outline-none" />
      </span>
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="row-card flex min-h-[46px] items-center gap-3 rounded-full border border-line p-4">
      <span className="w-24 text-body">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 appearance-none bg-transparent text-right text-body text-charcoal-60 focus:text-charcoal focus:outline-none" style={{ textAlignLast: "right" }}>
        <option value="">Not set</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
