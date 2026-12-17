import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "Rent a Fitness Partner | Work out with an ID-verified partner",
  description: "Book an ID-verified fitness partner: strength, cardio, yoga, outdoor, water, combat, dance and sports, in person or on a video call. Join the launch list to hear when booking opens.",
};

export default function Home() { return <Landing />; }
