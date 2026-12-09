"use client";

import Link from "next/link";
import { buttonVariants, type ButtonVariant, type ButtonSize } from "@/components/ui/button";

export interface CtaProps {
  ctaEnabled?: boolean;
  text: string;
  link: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  onClick?: () => void;
}

export function Cta({ cta }: { cta: CtaProps }) {
  if (!cta.ctaEnabled || !cta.link) return null;
  const className = buttonVariants({ variant: cta.variant, size: cta.size });
  return cta.link.startsWith("#")
    ? <a href={cta.link} className={className} onClick={cta.onClick}>{cta.text}</a>
    : <Link href={cta.link} className={className} onClick={cta.onClick}>{cta.text}</Link>;
}
