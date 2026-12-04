import { MessagesSquare, Coffee, Compass, Ticket, Dumbbell, Trees, Palette, Gamepad2, Languages, BookOpen, ShoppingBag, Sun, type LucideIcon } from "@/components/hi";
import type { ActivityId } from "@/lib/types";

export const ACTIVITY_ICON: Record<ActivityId, LucideIcon> = {
  conversation: MessagesSquare, food: Coffee, exploration: Compass, events: Ticket, fitness: Dumbbell,
  outdoors: Trees, arts: Palette, gaming: Gamepad2, language: Languages, learning: BookOpen, shopping: ShoppingBag, everyday: Sun,
};
