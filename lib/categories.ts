import type { LucideIcon } from "@/components/hi";
import { Basket, House, Bulb, Bus, GradCap, Books, Laptop, Medicine, Shampoo, Shirt, Baby, Alert } from "@/components/hi";
import type { CategoryId } from "./types";

export const CATEGORIES: { id: CategoryId; name: string; short: string; Icon: LucideIcon }[] = [
  { id: "childcare", name: "Childcare", short: "Childcare", Icon: Baby },
  { id: "clothing", name: "Clothing", short: "Clothing", Icon: Shirt },
  { id: "food", name: "Food", short: "Food", Icon: Basket },
  { id: "health", name: "Healthcare", short: "Healthcare", Icon: Medicine },
  { id: "housing", name: "Housing", short: "Housing", Icon: House },
  { id: "personal_care", name: "Personal Care", short: "Personal Care", Icon: Shampoo },
  { id: "books", name: "School Supplies", short: "School Supplies", Icon: Books },
  { id: "technology", name: "Technology", short: "Technology", Icon: Laptop },
  { id: "transportation", name: "Transportation", short: "Transportation", Icon: Bus },
  { id: "tuition", name: "Tuition & Fees", short: "Tuition & Fees", Icon: GradCap },
  { id: "utilities", name: "Utilities", short: "Utilities", Icon: Bulb },
  { id: "emergency", name: "Other", short: "Other", Icon: Alert },
];

export const category = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const dollars = (cents: number) => {
  const d = cents / 100;
  return `$${d.toLocaleString("en-US", { minimumFractionDigits: d % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

export const progress = (raised: number, goal: number) => Math.min(100, goal > 0 ? Math.round((raised / goal) * 100) : 0);
