"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "./store";
import { browseServices } from "./services-api";

/** True once the signed-in student has at least one live service. Drives Dashboard in the menu. */
export function useHasLiveServices(): boolean {
  const { me, signedIn } = useApp();
  const path = usePathname();
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!signedIn || !me.student || !me.id) { setLive(false); return; }
    let on = true;
    browseServices({ studentId: me.id }).then((l) => { if (on) setLive(l.some((s) => s.status === "active")); }).catch(() => {});
    return () => { on = false; };
  }, [signedIn, me.student, me.id, path]);
  return live;
}
