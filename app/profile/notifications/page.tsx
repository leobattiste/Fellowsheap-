"use client";
import { useApp } from "@/lib/store";
import { NavBar, Group, Row, Switch } from "@/components/ui";
import type { NotificationPrefs } from "@/lib/types";

export default function NotificationSettings() {
  const { me, updatePrefs } = useApp();
  const t = (k: keyof NotificationPrefs, label: string, sub: string) => (
    <Row label={label} sub={sub} right={<Switch label={label} checked={me.prefs[k]} onChange={(v) => updatePrefs({ [k]: v })} />} />
  );
  return (
    <>
      <NavBar small title="Notification settings" />
      <Group footer="These control what appears on your Notifications page. Email and push alerts are coming soon.">
        {t("donations", "Donations", "When someone supports your campaign")}
        {t("requests", "Message requests", "When someone new messages you")}
        {t("follows", "New followers", "When someone follows you")}
        {t("updates", "Campaign updates", "From campaigns you supported and people you follow")}
      </Group>
    </>
  );
}
