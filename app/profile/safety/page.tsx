"use client";
import { useState } from "react";
import { ShieldCheck, MapPin, UserCheck, Eye, Ban, Phone, HeartHandshake } from "lucide-react";
import { useApp } from "@/lib/store";
import { NavBar, Group, Row, Switch } from "@/components/ui";

export default function Safety() {
  const { blocked, conversations, fellow, setBlocked, showToast } = useApp();
  const nameOf = (id: string) => fellow(id)?.displayName ?? conversations.find((c) => c.peer.id === id)?.peer.name ?? "Blocked user";
  const [p, set] = useState({ checkins: true, distance: true, online: false });

  return (
    <>
      <NavBar title="Privacy & Safety" back />
      <div className="mx-4 rounded-[20px] border border-line p-4">
        <div className="flex items-center gap-2 text-headline text-forest"><ShieldCheck className="h-5 w-5" /> Safety center</div>
        <ul className="mt-3 space-y-2.5 text-subhead">
          {[
            [MapPin, "Meet in public places, especially for a first session."],
            [UserCheck, "Every Fellow and Member verifies their identity and age (18+)."],
            [Phone, "Share your booking with a trusted contact from the booking screen."],
            [HeartHandshake, "Fellowsheap is platonic only. Report any romantic or sexual request."],
          ].map(([I, t]) => { const Icon = I as typeof MapPin; return <li key={t as string} className="flex gap-2.5"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-forest" />{t as string}</li>; })}
        </ul>
        <p className="mt-3 text-footnote text-charcoal-60">Companionship isn&apos;t therapy, caregiving, medical help or crisis counseling. In an emergency, call 911. For a mental health crisis, call or text 988.</p>
      </div>

      <Group header="Safety">
        <Row label="Check in after in-person sessions" right={<Switch label="Check-ins" checked={p.checkins} onChange={(v) => set({ ...p, checkins: v })} />} />
      </Group>
      <Group header="Privacy" footer="Your exact location, legal surname and contact details are never shown.">
        <Row icon={<MapPin className="h-[17px] w-[17px]" />} label="Show approximate distance" right={<Switch label="Show distance" checked={p.distance} onChange={(v) => set({ ...p, distance: v })} />} />
        <Row icon={<Eye className="h-[17px] w-[17px]" />} iconBg="#555555" label="Show when I'm active" right={<Switch label="Show activity" checked={p.online} onChange={(v) => set({ ...p, online: v })} />} />
      </Group>
      <Group header="Blocked">
        {blocked.length ? blocked.map((id) => {
          return <Row key={id} icon={<Ban className="h-[17px] w-[17px]" />} iconBg="#2B2B2B" label={nameOf(id)}
            right={<button className="text-subhead font-semibold text-forest" onClick={() => { setBlocked(id, false); showToast("Unblocked"); }}>Unblock</button>} />;
        }) : <Row label={<span className="text-charcoal-60">No one blocked</span>} />}
      </Group>
    </>
  );
}
