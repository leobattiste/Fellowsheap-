import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "fittted | Work out with an ID-verified partner",
  description: "Book an ID-verified fitness partner: strength, cardio, yoga, sports, dance, combat, outdoor, recovery and adaptive training, always in person. Join the launch list to hear when booking opens.",
};

export default function Home() { return <Landing />; }
