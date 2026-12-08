import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "Fellowsheap | Help college students afford the essentials",
  description: "A place for college students to raise money for everyday necessities. Create your campaign ahead of our public launch.",
};

export default function Home() { return <Landing />; }
