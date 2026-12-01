"use client";
import { useApp } from "@/lib/store";
import { Sheet, Group, Row } from "./ui";

export function ReportSheet({ open, onClose, name }: { open: boolean; onClose: () => void; name: string }) {
  const { showToast } = useApp();
  const reasons = ["Romantic or sexual solicitation", "Harassment or threats", "Scam or payment outside Fellowsheap", "Fake or misleading profile", "Underage user", "Something else"];
  return (
    <Sheet open={open} onClose={onClose} title={`Report ${name}`} detent="large">
      <p className="px-8 pb-2 text-center text-subhead text-charcoal-60">Reports are confidential. Our team reviews every one, usually within 24 hours.</p>
      <Group>
        {reasons.map((r) => <Row key={r} label={r} chevron onClick={() => { onClose(); showToast("Report sent. Thank you."); }} />)}
      </Group>
      <p className="px-8 pt-4 text-center text-footnote text-charcoal-60">If you&apos;re in immediate danger, call 911.</p>
    </Sheet>
  );
}
