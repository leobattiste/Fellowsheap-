import type { Metadata } from "next";
import { Landing } from "@/components/landing";

export const metadata: Metadata = {
  title: "Rent a Gym Partner | Train with a verified college student",
  description: "Book a verified college student as your gym partner: lifting, cardio, classes and sports, in person or on a video call. Join the launch list to hear when booking opens.",
};

export default function Home() { return <Landing />; }
