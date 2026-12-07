"use client";
import { useApp } from "@/lib/store";
import { Sheet, Group, Row } from "./ui";

const CAMPAIGN_REASONS = ["Not a real student or need", "Misleading or false information", "Asks for payment outside Fellowsheap", "Inappropriate content", "Something else"];
const PERSON_REASONS = ["Harassment or unwanted messages", "Romantic or sexual solicitation", "Scam or payment outside Fellowsheap", "Fake or misleading profile", "Something else"];

export function ReportSheet({ open, onClose, name, subjectId, campaignId }: { open: boolean; onClose: () => void; name: string; subjectId: string; campaignId?: string }) {
  const { report } = useApp();
  const reasons = campaignId ? CAMPAIGN_REASONS : PERSON_REASONS;
  return (
    <Sheet open={open} onClose={onClose} title={campaignId ? "Report campaign" : `Report ${name}`} detent="large">
      <p className="px-8 pb-2 text-center text-subhead text-charcoal-60">Reports are confidential. Our team reviews every one.</p>
      <Group>
        {reasons.map((r) => <Row key={r} label={r} chevron onClick={() => { onClose(); report({ subjectId, campaignId, reason: r }); }} />)}
      </Group>
      <p className="px-8 pt-4 text-center text-footnote text-charcoal-60">If you&apos;re in immediate danger, call 911.</p>
    </Sheet>
  );
}
