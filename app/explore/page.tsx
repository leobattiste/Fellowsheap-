import { redirect } from "next/navigation";

/** Explore moved to /students. Keeps old links working. */
export default function Explore() { redirect("/students"); }
