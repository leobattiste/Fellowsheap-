"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { Button, Group, Segmented, Sheet } from "@/components/ui";
import { Field, Select } from "@/components/fields";
import { PhotoManager } from "@/components/photo-manager";
import { LocationInput } from "@/components/location";
import { CATEGORIES, categoryOf, RULES, type DeliveryType, type PricingType } from "@/lib/services";
import { DAYS, DAY_LABEL, TIMES, TIME_LABEL, deleteService, getService, saveService, type ServiceInput } from "@/lib/services-api";

const EMPTY: ServiceInput = {
  category: "", subcategory: null, title: "", description: "", delivery: ["in_person"], pricing: "hourly", priceCents: 2000,
  city: null, state: null, radiusMiles: 10, lat: null, lng: null, availability: { days: [], times: [], note: "" }, photos: [],
};

export default function Page() {
  return <Suspense><ServiceEditor /></Suspense>;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick}
    className={clsx("pressable inline-flex h-[40px] items-center rounded-full border px-4 text-body", on ? "border-forest bg-forest text-cream" : "border-line")}>{children}</button>;
}

function ServiceEditor() {
  const { me, showToast, uploadPhoto } = useApp();
  const router = useRouter();
  const id = useSearchParams().get("id") ?? undefined;
  const [f, setF] = useState<ServiceInput>({ ...EMPTY, city: me.city, state: me.state });
  const [price, setPrice] = useState("20");
  const [loaded, setLoaded] = useState(!id);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const up = (p: Partial<ServiceInput>) => setF((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!id) return;
    getService(id).then((s) => {
      if (!s) { showToast("Service not found"); router.replace("/profile/services"); return; }
      const { category, subcategory, title, description, delivery, pricing, priceCents, city, state, radiusMiles, lat, lng, availability, photos } = s;
      setF({ category, subcategory, title, description, delivery, pricing, priceCents, city, state, radiusMiles: radiusMiles ?? 10, lat, lng, availability, photos });
      setPrice(String(priceCents / 100));
      setLoaded(true);
    }).catch((e) => showToast((e as Error).message));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cat = categoryOf(f.category);
  const cents = Math.round(Number(price.replace(/[^0-9.]/g, "")) * 100);
  const inPerson = f.delivery.includes("in_person");
  const problems = [
    !f.category && "Choose a category",
    f.category && f.category !== "other" && !f.subcategory && "Choose a subcategory",
    f.title.trim().length < 3 && "Add a title",
    f.description.trim().length < 20 && "Describe the service in at least 20 characters",
    !(cents >= 500 && cents <= 100000) && "Set a price between $5 and $1,000",
    inPerson && (!f.city?.trim() || f.lat == null) && "Pick the area you work in",
    f.availability.days.length === 0 && "Pick the days you're available",
  ].filter(Boolean) as string[];

  const save = async (publish: boolean) => {
    if (publish && problems.length) { showToast(problems[0]); return; }
    if (!publish && !f.category) { showToast("Choose a category first"); return; }
    if (!publish && f.title.trim().length < 3) { showToast("Add a title first"); return; }
    setBusy(true);
    try {
      await saveService({ id: me.id, name: me.name, username: me.username ?? "", avatarUrl: me.avatarUrl, college: me.college, major: me.major, languages: me.languages ?? [] },
        { ...f, priceCents: Math.min(Math.max(cents || 500, 500), 100000) }, { id, publish });
      showToast(!publish ? "Draft saved" : f.category === "other" ? "Sent for review" : "Service is live");
      router.push("/profile/services");
    } catch (e) { showToast((e as Error).message); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!id) return;
    try { await deleteService(id); showToast("Service deleted"); router.push("/profile/services"); }
    catch (e) { showToast((e as Error).message); router.push("/profile/services"); }
  };

  if (!me.student) { if (typeof window !== "undefined") router.replace("/profile/services"); return null; }
  if (!loaded) return <div className="space-y-2.5 px-4">{[0, 1, 2].map((i) => <div key={i} className="h-[46px] animate-pulse rounded-full bg-cream-200" />)}</div>;

  const toggleIn = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="min-w-0 pb-8">
      <div className="px-4"><h2 className="text-title3 font-semibold">{id ? "Edit service" : "Add a service"}</h2></div>

      <Group header="Service">
        <Select label="Category" value={f.category} onChange={(v) => up({ category: v, subcategory: null })}
          options={CATEGORIES.map((c) => [c.slug, c.name] as [string, string])} />
        {cat && cat.subs.length > 0 && (
          <Select label="Type" value={f.subcategory ?? ""} onChange={(v) => up({ subcategory: v || null })} options={cat.subs.map((x) => [x, x] as [string, string])} />
        )}
        <Field label="Title" value={f.title} onChange={(v) => up({ title: v.slice(0, 80) })} placeholder="Dorm moving help" />
        <label className="block rounded-[20px] border border-line p-4">
          <span className="text-headline">Description</span>
          <textarea value={f.description} onChange={(e) => up({ description: e.target.value.slice(0, 2000) })} rows={4}
            placeholder="What you do, what's included and anything clients should know"
            className="mt-1 w-full resize-none bg-transparent text-body text-charcoal-60 outline-none focus:text-charcoal" />
          <span className="block text-right text-subhead text-charcoal-60">{f.description.length}/2000</span>
        </label>
        {f.category === "other" && <p className="px-1 text-subhead text-charcoal-60">Services in Other are reviewed before they go live.</p>}
        {f.category === "companionship" && <p className="px-1 text-subhead text-charcoal-60">Companionship is strictly platonic and meets in public places or online.</p>}
      </Group>

      <Group header="Pricing" footer="Clients see this price, and you keep all of it. There are no booking fees.">
        <Segmented<PricingType> options={[{ value: "hourly", label: "Hourly" }, { value: "fixed", label: "Fixed price" }]} value={f.pricing} onChange={(v) => up({ pricing: v })} />
        <Field label={f.pricing === "hourly" ? "Per hour" : "Price"} prefix="$" value={price} onChange={(v) => setPrice(v.replace(/[^0-9.]/g, "").slice(0, 7))} placeholder="20" />
      </Group>

      <Group header="Where">
        <div className="flex flex-wrap gap-2 px-1">
          {([["in_person", "In person"], ["remote", "Remote"]] as [DeliveryType, string][]).map(([v, l]) => (
            <Chip key={v} on={f.delivery.includes(v)} onClick={() => { const next = toggleIn(f.delivery, v); if (next.length) up({ delivery: next }); }}>{l}</Chip>
          ))}
        </div>
        {inPerson && <>
          <LocationInput label="Area you work in" placeholder="City, neighborhood or campus" value={[f.city, f.state].filter(Boolean).join(", ")}
            onPick={(p) => up({ city: p.city ?? p.label.split(",")[0], state: p.state, lat: p.lat, lng: p.lng })} onClear={() => up({ city: null, state: null, lat: null, lng: null })} onError={showToast} />
          <p className="px-1 text-subhead text-charcoal-60">Clients see an approximate area, never your exact location.</p>
          <Select label="Travel" value={String(f.radiusMiles ?? 10)} onChange={(v) => up({ radiusMiles: Number(v) || 10 })}
            options={[5, 10, 15, 25, 50].map((n) => [String(n), `Up to ${n} miles`] as [string, string])} />
        </>}
      </Group>

      <Group header="Availability">
        <div className="flex flex-wrap gap-2 px-1">
          {DAYS.map((d) => <Chip key={d} on={f.availability.days.includes(d)} onClick={() => up({ availability: { ...f.availability, days: toggleIn(f.availability.days, d) } })}>{DAY_LABEL[d]}</Chip>)}
        </div>
        <div className="flex flex-wrap gap-2 px-1">
          {TIMES.map((t) => <Chip key={t} on={f.availability.times.includes(t)} onClick={() => up({ availability: { ...f.availability, times: toggleIn(f.availability.times, t) } })}>{TIME_LABEL[t]}</Chip>)}
        </div>
        <Field label="Note" value={f.availability.note ?? ""} onChange={(v) => up({ availability: { ...f.availability, note: v.slice(0, 120) } })} placeholder="Not during finals week" />
      </Group>

      <Group header="Photos" footer="Optional. Show your work, tools or results. No photos of other people without their permission.">
        <PhotoManager photos={f.photos} onChange={(p) => up({ photos: p.slice(0, 8) })} upload={uploadPhoto} />
      </Group>

      <Group header="Rules">
        <ul className="space-y-1.5 px-1 text-body text-charcoal-60">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </Group>

      <div className="mt-6 flex flex-col gap-2 px-4 sm:flex-row">
        <Button disabled={busy} onClick={() => save(true)} className="sm:w-fit">{f.category === "other" ? "Submit for review" : id ? "Save and publish" : "Publish"}</Button>
        <Button variant="tinted" disabled={busy} onClick={() => save(false)} className="sm:w-fit">Save draft</Button>
        {id && <Button variant="plain" disabled={busy} onClick={() => setConfirmDel(true)} className="!text-[#D92D20] sm:ml-auto sm:w-fit">Delete</Button>}
      </div>
      {problems.length > 0 && <p className="mt-3 px-4 text-subhead text-charcoal-60">Still needed: {problems.join(", ").toLowerCase()}.</p>}

      <Sheet open={confirmDel} onClose={() => setConfirmDel(false)} title="Delete this service?" detent="auto">
        <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          <p className="text-body text-charcoal-60">It disappears from your profile and search. Past bookings stay in your history.</p>
          <Button className="mt-4 w-full !border-[#D92D20] !bg-[#D92D20]" onClick={remove}>Delete service</Button>
        </div>
      </Sheet>
    </div>
  );
}
