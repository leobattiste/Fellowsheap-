"use client";
import { useApp } from "@/lib/store";
import { Sheet, Group, Row } from "./ui";

const REASONS = ["Romantic or sexual solicitation", "Harassment or threats", "Scam or payment outside Fellowsheap", "Fake or misleading profile", "Underage user", "Something else"];

export function ReportSheet({ open, onClose, name, subjectId }: { open: boolean; onClose: () => void; name: string; subjectId: string }) {
  const { report } = useApp();
  return (
    <Sheet open={open} onClose={onClose} title={`Report ${name}`} detent="large">
      <p className="px-8 pb-2 text-center text-subhead text-charcoal-60">Reports are confidential. Our team reviews every one, usually within 24 hours.</p>
      <Group>
        {REASONS.map((r) => <Row key={r} label={r} chevron onClick={() => { onClose(); report(subjectId, r); }} />)}
      </Group>
      <p className="px-8 pt-4 text-center text-footnote text-charcoal-60">If you&apos;re in immediate danger, call 911.</p>
    </Sheet>
  );
}
