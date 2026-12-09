import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
export type ButtonSize = "default" | "sm" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  default: "border border-forest bg-forest text-cream",
  destructive: "border border-status-changes bg-status-changes text-cream",
  outline: "border border-line bg-cream text-forest",
  secondary: "border border-line bg-cream text-forest",
  ghost: "text-forest hover:bg-sage-100",
  link: "text-forest underline-offset-4 hover:underline",
};
const sizes: Record<ButtonSize, string> = {
  default: "min-h-[46px] px-5 py-2.5",
  sm: "min-h-[38px] px-4 py-2",
  lg: "min-h-[46px] px-7 py-2.5",
  icon: "h-[46px] w-[46px]",
};

export function buttonVariants({ variant = "default", size = "default", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn("pressable inline-flex items-center justify-center gap-2 rounded-full text-[16px] font-normal disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2", variants[variant], sizes[size], className);
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={buttonVariants({ variant, size, className })} {...props} />
));
Button.displayName = "Button";
