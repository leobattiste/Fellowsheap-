import type { LucideIcon } from "@/components/hi";
import { Basket, House, Bulb, Bus, GradCap, Books, Laptop, Medicine, Shampoo, Shirt, Baby, Alert } from "@/components/hi";
import type { CategoryId } from "./types";

export const CATEGORIES: { id: CategoryId; name: string; short: string; Icon: LucideIcon }[] = [
  { id: "food", name: "Food and groceries", short: "Food", Icon: Basket },
  { id: "housing", name: "Housing", short: "Housing", Icon: House },
  { id: "utilities", name: "Utilities", short: "Utilities", Icon: Bulb },
  { id: "transportation", name: "Transportation", short: "Transportation", Icon: Bus },
  { id: "tuition", name: "Tuition and fees", short: "Tuition", Icon: GradCap },
  { id: "books", name: "Books and school supplies", short: "Books", Icon: Books },
  { id: "technology", name: "Technology", short: "Technology", Icon: Laptop },
  { id: "health", name: "Health and wellness", short: "Health", Icon: Medicine },
  { id: "personal_care", name: "Personal care", short: "Personal care", Icon: Shampoo },
  { id: "clothing", name: "Clothing", short: "Clothing", Icon: Shirt },
  { id: "childcare", name: "Childcare", short: "Childcare", Icon: Baby },
  { id: "emergency", name: "Emergencies", short: "Emergencies", Icon: Alert },
];

export const category = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export const dollars = (cents: number) => {
  const d = cents / 100;
  return `$${d.toLocaleString("en-US", { minimumFractionDigits: d % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

export const progress = (raised: number, goal: number) => Math.min(100, goal > 0 ? Math.round((raised / goal) * 100) : 0);
