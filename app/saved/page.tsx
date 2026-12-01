"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useApp } from "@/lib/store";
import { NavBar, Empty, Button } from "@/components/ui";
import { FellowTile } from "@/components/fellow-card";

export default function Saved() {
  const { saved, fellow } = useApp();
  const list = saved.map(fellow).filter(Boolean);
  return (
    <>
      <NavBar title="Saved" />
      {list.length ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pt-2">
          {list.map((f) => <FellowTile key={f!.id} f={f!} />)}
        </div>
      ) : (
        <Empty icon={<Heart className="h-7 w-7" />} title="Nothing saved yet" text="Tap the heart on any Fellow to keep them here for your next plan."
          action={<Link href="/discover"><Button variant="tinted" className="h-10 text-subhead">Browse Fellows</Button></Link>} />
      )}
    </>
  );
}
