"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ScanFace, Check } from "@/components/hi";
import { useApp } from "@/lib/store";
import { NavBar, Group, Row, Button, Sheet } from "@/components/ui";

export default function Account() {
  const { me, updateMe, verify: runVerify, showToast, signedIn } = useApp();
  const router = useRouter();
  useEffect(() => { if (!signedIn) router.replace("/sign-in"); }, [signedIn, router]);
  const [name, setName] = useState(me.name);
  const [city, setCity] = useState(me.city);
  const [verify, setVerify] = useState<null | "intro" | "done">(null);
  useEffect(() => { setName(me.name); setCity(me.city); }, [me.name, me.city]);
  const dirty = name !== me.name || city !== me.city;

  return (
    <>
      <NavBar title="Account" back large={false}
        right={<button disabled={!dirty} onClick={async () => { await updateMe({ name: name.trim() || me.name, city }); showToast("Saved"); }} className="text-headline disabled:opacity-30">Save</button>} />
      <Group header="Personal information" footer="Fellows see your first name and last initial only. Your legal surname, phone and address are never shown.">
        <Field label="Name" value={name} onChange={setName} />
        <Field label="City" value={city} onChange={setCity} />
        <Row label="Email" detail={me.email || "Not set"} />
      </Group>
      <Group header="Verification" footer="Identity and age verification is required before booking or offering sessions.">
        <Row icon={<ScanFace className="h-6 w-6" />} label="Identity & age" detail={me.verified ? "Verified" : "Not verified"} chevron={!me.verified}
          onClick={me.verified ? undefined : () => setVerify("intro")} />
      </Group>

      <Sheet open={verify !== null} onClose={() => setVerify(null)} title="Verify identity">
        {verify === "intro" ? (
          <div className="px-6 pt-6 text-center">
            <ScanFace className="h-6 w-6 mx-auto text-forest" strokeWidth={1.4} />
            <h2 className="mt-4 font-serif text-title1 font-semibold">Confirm it&apos;s you</h2>
            <p className="mt-2 text-subhead text-charcoal-60">Scan a government ID and take a quick selfie. Your documents go to our verification partner and are never shown on your profile.</p>
            <ol className="mt-6 space-y-3 text-left text-body">
              {["Photograph the front of your ID", "Take a short selfie video", "Get a result in about two minutes"].map((t, i) => (
                <li key={t} className="flex items-center gap-3"><span className="grid h-7 w-7 place-items-center rounded-full border border-line text-footnote font-semibold text-forest">{i + 1}</span>{t}</li>
              ))}
            </ol>
            <Button className="mt-8 w-full" onClick={async () => { if (await runVerify()) setVerify("done"); }}>Start verification</Button>
            <p className="mt-2 text-caption text-charcoal-60">Test mode: completes instantly. Launch uses Stripe Identity or a similar provider.</p>
          </div>
        ) : (
          <div className="px-6 pt-16 text-center">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-forest text-cream"><Check className="h-6 w-6" strokeWidth={3} /></span>
            <h2 className="mt-5 font-serif text-title1 font-semibold">You&apos;re verified</h2>
            <p className="mt-2 text-subhead text-charcoal-60">A verified badge now shows wherever Fellows see you.</p>
            <Button className="mt-8 w-full" onClick={() => setVerify(null)}>Done</Button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="row-card flex min-h-[46px] items-center gap-3 rounded-group border border-line px-2.5">
      <span className="flex flex-1 items-center gap-3">
        <span className="w-20 text-body">{label}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 bg-transparent text-right text-body text-charcoal-60 focus:text-charcoal focus:outline-none" />
      </span>
    </label>
  );
}
