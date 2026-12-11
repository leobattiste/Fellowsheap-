import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "Rent a College Student | Hire verified college students",
  description: "Hire verified college students for errands, moving, tutoring, design, pet care, companionship and more. Join the launch list to hear when booking opens.",
};

export default function Home() { return <Landing />; }
