import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confirm your email | Fellowsheap",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ConfirmationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
