import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "Fellowsheap | Provide support to college students",
  description: "Help college students cover groceries, rent and books. Join the Fellowsheap launch list to hear when giving opens.",
};

export default function Home() { return <Landing />; }
