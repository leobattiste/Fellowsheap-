"use client";
import { useApp } from "@/lib/store";
import { Sheet, Group, Row } from "./ui";

const PERSON_REASONS = ["Harassment or unwanted messages", "Romantic or sexual solicitation", "Scam or payment outside the app", "Fake or misleading profile", "Something else"];

export function ReportSheet({ open, onClose, name, subjectId }: { open: boolean; onClose: () => void; name: string; subjectId: string }) {
  const { report } = useApp();
  return (
    <Sheet open={open} onClose={onClose} title={`Report ${name}`} detent="large">
      <p className="px-8 pb-2 text-center text-subhead text-charcoal-60">Reports are confidential. Our team reviews every one.</p>
      <Group>
        {PERSON_REASONS.map((r) => <Row key={r} label={r} chevron onClick={() => { onClose(); report({ subjectId, reason: r }); }} />)}
      </Group>
      <p className="px-8 pt-4 text-center text-footnote text-charcoal-60">If you&apos;re in immediate danger, call 911.</p>
    </Sheet>
  );
}
