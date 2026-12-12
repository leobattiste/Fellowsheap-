"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { Avatar, Button, Empty, Group, Row, Switch } from "@/components/ui";
import type { Person } from "@/lib/types";

export default function Blocked() {
  const { loadBlocked, setBlocked, showToast, blocked, me, updateProfile } = useApp();
  const [list, setList] = useState<Person[] | null>(null);
  useEffect(() => { loadBlocked().then(setList); }, [loadBlocked, blocked.length]);
  return (
    <>
      <Group header="Messages" footer="When off, people you haven't talked with can't send you new message requests.">
        <Row label="Receive message requests" right={<Switch label="Receive message requests" checked={me.allowRequests}
          onChange={async value => { if (await updateProfile({ allowRequests: value })) showToast(value ? "Message requests on" : "Message requests off"); }} />} />
      </Group>
      <Group header="Profile" footer="Your name, photo, bio and services stay visible so clients can book you. Your school, details, links and gallery show only to people you've messaged or booked with.">
        <Row label="Private profile" right={<Switch label="Private profile" checked={me.isPrivate}
          onChange={async value => { if (await updateProfile({ isPrivate: value })) showToast(value ? "Your profile is private" : "Your profile is public"); }} />} />
      </Group>
      <h2 className="mx-4 mb-2 mt-6 text-headline">Blocked people</h2>
      {list && list.length ? (
        <ul className="flex flex-col gap-2.5 px-4 pt-2">
          {list.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-[20px] border border-line p-4">
              <Avatar person={p} size={44} />
              <div className="min-w-0 flex-1"><p className="truncate text-body font-semibold">{p.name}</p>{p.username && <p className="text-footnote text-charcoal-60">@{p.username}</p>}</div>
              <Button variant="tinted" onClick={async () => { await setBlocked(p.id, false); showToast(`${p.name.split(" ")[0]} unblocked`); }}>Unblock</Button>
            </li>
          ))}
        </ul>
      ) : list ? <Empty title="No one blocked" text="People you block can't message you, follow you or book your services." /> : null}
    </>
  );
}
