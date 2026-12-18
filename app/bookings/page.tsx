"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/lib/store";
import { BookingList } from "@/components/booking-list";
import { myBookings, type Booking } from "@/lib/bookings-api";

export default function Page() { return <Suspense><Bookings /></Suspense>; }

/** What you've booked as a customer. Students manage bookings of their services in Dashboard. */
function Bookings() {
  const { me, signedIn, showToast } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const [list, setList] = useState<Booking[] | null>(null);
  const load = useCallback(() => myBookings().then((l) => {
    // A link to a booking of your own service (from a notification) belongs in Dashboard.
    const target = l.find((b) => b.id === params.get("b"));
    if (target && target.studentId === me.id) { router.replace(`/dashboard?b=${target.id}`); return; }
    setList(l.filter((b) => b.clientId === me.id));
  }).catch((e) => { showToast((e as Error).message); setList([]); }), [showToast, me.id, params, router]);
  useEffect(() => { if (signedIn) load(); }, [signedIn, load]);
  useEffect(() => { if (params.get("paid")) showToast("Payment received. You're booked."); }, [params, showToast]);

  if (!signedIn) return <div className="px-4"><h1 className="text-largetitle font-bold">Bookings</h1><p className="mt-2 text-body text-charcoal-60"><button type="button" onClick={() => window.dispatchEvent(new CustomEvent("open-auth", { detail: "in" }))} className="underline underline-offset-4">Sign in</button> to see your bookings.</p></div>;
  return (
    <div className="min-w-0 pb-10">
      <div className="px-4 pb-1 pt-0.5"><h1 className="text-largetitle font-bold">Bookings</h1></div>
      <BookingList side="client" list={list} load={load} highlight={params.get("b")} />
    </div>
  );
}
