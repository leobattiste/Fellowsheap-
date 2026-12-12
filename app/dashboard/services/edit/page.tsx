"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { useApp } from "@/lib/store";
import { Button, Group, NavBar, Segmented, Sheet, Switch } from "@/components/ui";
import { Field, Select } from "@/components/fields";
import { LocationInput } from "@/components/location";
import { CATEGORIES, categoryOf, askCertified, isListedSub, RULES, type DeliveryType, type PricingType } from "@/lib/services";
import { DAYS, HOUR_OPTIONS, deleteService, getService, saveService, type Day, type DayHours, type ServiceInput } from "@/lib/services-api";

const DAY_NAME: Record<Day, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const OWN = "__own__";
type Where = "in_person" | "remote" | "both";
const DEFAULT_HOURS: DayHours = { from: "09:00", to: "17:00" };

const EMPTY: ServiceInput = {
  category: "", subcategory: null, title: "", description: "", delivery: ["in_person"], pricing: "hourly", priceCents: 2000,
  city: null, state: null, radiusMiles: 10, lat: null, lng: null, availability: { days: [], times: [], hours: {}, note: "" }, certified: null, credential: null,
};

export default function Page() {
  return <Suspense><ServiceEditor /></Suspense>;
}

/**
 * Add or edit a service, in order: category, subcategory (or add your own), title and description,
 * delivery method, pricing, days and times, location, and certification where it applies.
 */
function ServiceEditor() {
  const { me, showToast } = useApp();
  const router = useRouter();
  const id = useSearchParams().get("id") ?? undefined;
  const [f, setF] = useState<ServiceInput>({ ...EMPTY, city: me.city, state: me.state });
  const [own, setOwn] = useState(false);
  const [price, setPrice] = useState("20");
  const [loaded, setLoaded] = useState(!id);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const up = (p: Partial<ServiceInput>) => setF((x) => ({ ...x, ...p }));
  const back = "/dashboard?tab=services";

  useEffect(() => {
    if (!id) return;
    getService(id).then((s) => {
      if (!s) { showToast("Service not found"); router.replace(back); return; }
      const { category, subcategory, title, description, delivery, pricing, priceCents, city, state, radiusMiles, lat, lng, availability, certified, credential } = s;
      setF({ category: categoryOf(category) ? category : "", subcategory, title, description, delivery, pricing, priceCents, city, state, radiusMiles: radiusMiles ?? 10, lat, lng, availability, certified, credential });
      setOwn(!!subcategory && !isListedSub(category, subcategory));
      setPrice(String(priceCents / 100));
      setLoaded(true);
    }).catch((e) => showToast((e as Error).message));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const cat = categoryOf(f.category);
  const cents = Math.round(Number(price.replace(/[^0-9.]/g, "")) * 100);
  const where: Where = f.delivery.length === 2 ? "both" : f.delivery[0] === "remote" ? "remote" : "in_person";
  const inPerson = f.delivery.includes("in_person");
  const hours = f.availability.hours ?? {};
  const days = DAYS.filter((d) => f.availability.days.includes(d));
  const ask = askCertified(f.category, f.subcategory);
  const custom = own && !!f.subcategory?.trim();
  const problems = [
    !f.category && "Choose a category",
    f.category && !f.subcategory?.trim() && "Choose a subcategory",
    f.title.trim().length < 3 && "Add a title",
    f.description.trim().length < 20 && "Describe the service in at least 20 characters",
    !(cents >= 500 && cents <= 100000) && "Set a price between $5 and $1,000",
    days.length === 0 && "Pick the days you're available",
    days.some((d) => hours[d] && hours[d]!.from >= hours[d]!.to) && "Check your times (end after start)",
    inPerson && (!f.city?.trim() || f.lat == null) && "Pick the area you work in",
    ask && f.certified == null && "Say whether you're certified",
  ].filter(Boolean) as string[];

  const save = async (publish: boolean) => {
    if (publish && problems.length) { showToast(problems[0]); return; }
    if (!publish && !f.category) { showToast("Choose a category first"); return; }
    if (!publish && f.title.trim().length < 3) { showToast("Add a title first"); return; }
    setBusy(true);
    try {
      const availability = { ...f.availability, days, times: [], hours: Object.fromEntries(days.map((d) => [d, hours[d] ?? DEFAULT_HOURS])) };
      await saveService({ id: me.id, name: me.name, username: me.username ?? "", avatarUrl: me.avatarUrl, college: me.college, major: me.major, languages: me.languages ?? [] },
        { ...f, subcategory: f.subcategory?.trim() || null, availability, certified: ask ? f.certified : null, priceCents: Math.min(Math.max(cents || 500, 500), 100000) }, { id, publish });
      showToast(!publish ? "Draft saved" : custom ? "Sent for review" : "Service is live");
      router.push(back);
    } catch (e) { showToast((e as Error).message); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!id) return;
    try { await deleteService(id); showToast("Service deleted"); } catch (e) { showToast((e as Error).message); }
    router.push(back);
  };

  if (!me.student) { if (typeof window !== "undefined") router.replace("/dashboard"); return null; }
  if (!loaded) return <div className="space-y-2.5 px-4">{[0, 1, 2].map((i) => <div key={i} className="h-[46px] animate-pulse rounded-full bg-cream-200" />)}</div>;

  const setDay = (d: Day, on: boolean) => {
    const next = on ? [...f.availability.days, d] : f.availability.days.filter((x) => x !== d);
    // A newly added day copies the hours of the day before it, so a week fills in quickly.
    const prev = days.filter((x) => DAYS.indexOf(x) < DAYS.indexOf(d)).pop();
    up({ availability: { ...f.availability, days: next, hours: on ? { ...hours, [d]: hours[d] ?? (prev ? hours[prev] : undefined) ?? DEFAULT_HOURS } : hours } });
  };
  const setHours = (d: Day, h: Partial<DayHours>) => up({ availability: { ...f.availability, hours: { ...hours, [d]: { ...(hours[d] ?? DEFAULT_HOURS), ...h } } } });

  return (
    <div className="min-w-0 pb-8">
      <NavBar small back={back} title={id ? "Edit service" : "Add a service"} />

      <Group header="Service">
        <Select label="Category" placeholder="Choose" value={f.category} onChange={(v) => { up({ category: v, subcategory: null, certified: null, credential: null }); setOwn(false); }}
          options={CATEGORIES.map((c) => [c.slug, c.name] as [string, string])} />
        {cat && (
          <Select label="Subcategory" placeholder="Choose" value={own ? OWN : f.subcategory ?? ""}
            onChange={(v) => { if (v === OWN) { setOwn(true); up({ subcategory: "", certified: null }); } else { setOwn(false); up({ subcategory: v || null, certified: null }); } }}
            options={[...cat.subs.map((x) => [x, x] as [string, string]), [OWN, "Add your own…"]]} />
        )}
        {cat && own && <>
          <Field label="Your subcategory" value={f.subcategory ?? ""} onChange={(v) => up({ subcategory: v.slice(0, 60) })} placeholder="What you offer" />
          <p className="px-1 text-subhead text-charcoal-60">Subcategories you add are reviewed before your service goes live.</p>
        </>}
        <Field label="Title" value={f.title} onChange={(v) => up({ title: v.slice(0, 80) })} placeholder="Dorm moving help" />
        <label className="block rounded-[20px] border border-line p-4">
          <span className="text-headline">Description</span>
          <textarea value={f.description} onChange={(e) => up({ description: e.target.value.slice(0, 2000) })} rows={4}
            placeholder="What you do, what's included and anything clients should know"
            className="mt-1 w-full resize-none bg-transparent text-body text-charcoal-60 outline-none focus:text-charcoal" />
          <span className="block text-right text-subhead text-charcoal-60">{f.description.length}/2000</span>
        </label>
        {f.category === "companionship" && <p className="px-1 text-subhead text-charcoal-60">Companionship is strictly platonic and meets in public places or online.</p>}
      </Group>

      <Group header="Delivery method">
        {/* row-card keeps the group from drawing a box around the tabs */}
        <div className="row-card"><Segmented<Where> options={[{ value: "in_person", label: "In person" }, { value: "remote", label: "Remote" }, { value: "both", label: "Both" }]} value={where}
          onChange={(v) => up({ delivery: (v === "both" ? ["in_person", "remote"] : [v]) as DeliveryType[] })} /></div>
      </Group>

      <Group header="Pricing" footer="Clients see this price, and you keep all of it. There are no booking fees.">
        <Segmented<PricingType> options={[{ value: "hourly", label: "Hourly" }, { value: "fixed", label: "Fixed price" }]} value={f.pricing} onChange={(v) => up({ pricing: v })} />
        <Field label={f.pricing === "hourly" ? "Per hour" : "Price"} prefix="$" value={price} onChange={(v) => setPrice(v.replace(/[^0-9.]/g, "").slice(0, 7))} placeholder="20" />
      </Group>

      <Group header="Availability" footer="Turn on the days you work and set the hours for each.">
        {DAYS.map((d) => {
          const on = f.availability.days.includes(d);
          const h = hours[d] ?? DEFAULT_HOURS;
          return (
            <div key={d} className={clsx("rounded-[20px] border border-line px-4", on ? "py-3" : "py-0")}>
              <div className="flex min-h-[46px] items-center justify-between gap-3">
                <span className="text-headline">{DAY_NAME[d]}</span>
                <Switch label={`Available on ${DAY_NAME[d]}`} checked={on} onChange={(v) => setDay(d, v)} />
              </div>
              {on && (
                <div className="flex items-center gap-2">
                  <TimeSelect label={`${DAY_NAME[d]} from`} value={h.from} onChange={(v) => setHours(d, { from: v })} />
                  <span className="text-charcoal-60">to</span>
                  <TimeSelect label={`${DAY_NAME[d]} until`} value={h.to} onChange={(v) => setHours(d, { to: v })} />
                </div>
              )}
            </div>
          );
        })}
        <Field label="Note" value={f.availability.note ?? ""} onChange={(v) => up({ availability: { ...f.availability, note: v.slice(0, 120) } })} placeholder="Not during finals week" />
      </Group>

      {inPerson && (
        <Group header="Location">
          <LocationInput label="City and state" placeholder="City, neighborhood or campus" value={[f.city, f.state].filter(Boolean).join(", ")}
            onPick={(p) => up({ city: p.city ?? p.label.split(",")[0], state: p.state, lat: p.lat, lng: p.lng })} onClear={() => up({ city: null, state: null, lat: null, lng: null })} onError={showToast} />
          <p className="px-1 text-subhead text-charcoal-60">Clients see an approximate area, never your exact location.</p>
          <Select label="Service radius" placeholder="Choose" value={String(f.radiusMiles ?? 10)} onChange={(v) => up({ radiusMiles: Number(v) || 10 })}
            options={[5, 10, 15, 25, 50].map((n) => [String(n), `${n} miles`] as [string, string])} />
        </Group>
      )}

      {ask && (
        <Group header="Certification" footer="Some services need a license or certification. Only offer what you're qualified to do. Clients see what you enter here.">
          <p className="row-card px-1 text-body">Are you certified for this service?</p>
          <Segmented<"yes" | "no" | ""> options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} value={f.certified == null ? "" : f.certified ? "yes" : "no"}
            onChange={(v) => up({ certified: v === "yes", credential: v === "yes" ? f.credential : null })} />
          {f.certified && <Field label="Certification" value={f.credential ?? ""} onChange={(v) => up({ credential: v.slice(0, 100) })} placeholder="Florida cosmetology license" />}
        </Group>
      )}

      <Group header="Rules">
        <ul className="space-y-1.5 px-1 text-body text-charcoal-60">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </Group>

      <div className="mt-6 flex flex-col gap-2 px-4 sm:flex-row">
        <Button disabled={busy} onClick={() => save(true)} className="sm:w-fit">{custom ? "Submit for review" : id ? "Save and publish" : "Publish"}</Button>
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

function TimeSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
      className="h-[46px] min-w-0 flex-1 appearance-none rounded-full border border-line bg-transparent px-4 text-center text-body focus:outline-none" style={{ textAlignLast: "center" }}>
      {HOUR_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
