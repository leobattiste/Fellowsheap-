"use client";
import { useState } from "react";
import { NavBar, Group, Row, Switch } from "@/components/ui";

export default function Notifications() {
  const [s, set] = useState({ messages: true, requests: true, reminders: true, reviews: true, email: true, product: false });
  const t = (k: keyof typeof s, label: string) => <Row label={label} right={<Switch label={label} checked={s[k]} onChange={(v) => set({ ...s, [k]: v })} />} />;
  return (
    <>
      <NavBar title="Notifications" back large={false} />
      <Group header="Push">
        {t("messages", "New messages")}
        {t("requests", "Booking requests and replies")}
        {t("reminders", "Session reminders")}
        {t("reviews", "New reviews")}
      </Group>
      <Group header="Email" footer="Receipts and safety notices are always sent.">
        {t("email", "Booking confirmations")}
        {t("product", "News and tips")}
      </Group>
    </>
  );
}
