import Link from "next/link";
import { NavBar } from "@/components/ui";
import { ChevronRight } from "@/components/hi";

export const metadata = { title: "Legal | fittted" };

const DOCS = [
  { href: "/legal/terms", label: "Terms of service" },
  { href: "/legal/privacy", label: "Privacy policy" },
  { href: "/legal/guidelines", label: "Community guidelines" },
];

/** Legal index: Terms, Privacy and Community guidelines. */
export default function LegalIndex() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <NavBar title="Legal" />
      <ul className="mx-4 overflow-hidden rounded-[20px] border border-line">
        {DOCS.map((d, i) => (
          <li key={d.href} className={i ? "border-t border-line" : ""}>
            <Link href={d.href} className="flex min-h-[52px] items-center gap-3 px-4 text-body"><span className="flex-1">{d.label}</span><ChevronRight className="h-5 w-5 text-charcoal-30" /></Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
