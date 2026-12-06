"use client";
import { useState } from "react";
import { NavBar, Group, Row, Switch } from "@/components/ui";

export default function Notifications() {
  const [s, set] = useState({ messages: true, requests: true, donations: true, updates: true, email: true, product: false });
  const t = (k: keyof typeof s, label: string) => <Row label={label} right={<Switch label={label} checked={s[k]} onChange={(v) => set({ ...s, [k]: v })} />} />;
  return (
    <>
      <NavBar title="Notifications" back large={false} />
      <Group header="Activity">
        {t("messages", "New messages")}
        {t("requests", "Message requests")}
        {t("donations", "Donations to my campaigns")}
        {t("updates", "Updates from campaigns I support")}
      </Group>
      <Group header="Email" footer="Receipts, verification codes and safety notices are always sent. Push and email notifications are coming soon.">
        {t("email", "Donation receipts and summaries")}
        {t("product", "News and tips")}
      </Group>
    </>
  );
}
