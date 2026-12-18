import Link from "next/link";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Dumbbell01Icon, WorkoutRunIcon, WorkoutSquatsIcon, Yoga01Icon, WorkoutStretchingIcon, HikingIcon,
  SwimmingIcon, BoxingGloveIcon, BasketballIcon, MusicNote01Icon, Activity01Icon,
} from "@hugeicons/core-free-icons";
import { NavBar } from "@/components/ui";
import { ChevronRight } from "@/components/hi";
import { ACTIVITY_CATEGORIES } from "@/lib/companions-catalog";

export const metadata = { title: "Categories | fittted", description: "Every kind of workout you can book a fitness partner for, from strength and cardio to dance and sports." };

const INFO: Record<string, { icon: IconSvgElement; text: string }> = {
  strength: { icon: Dumbbell01Icon, text: "Lift with someone: free weights, machines, kettlebells and bodyweight strength." },
  cardio: { icon: WorkoutRunIcon, text: "Runs, walks, rides and rowing with a partner who matches your pace." },
  functional: { icon: WorkoutSquatsIcon, text: "Circuits, HIIT, boot camps and conditioning that build all-round fitness." },
  "yoga-pilates": { icon: Yoga01Icon, text: "Yoga, Pilates and barre sessions with someone who flows alongside you." },
  mobility: { icon: WorkoutStretchingIcon, text: "Stretching, foam rolling and easy recovery days, done together." },
  outdoor: { icon: HikingIcon, text: "Hikes, trail runs, rucking and park workouts in the fresh air." },
  aquatic: { icon: SwimmingIcon, text: "Laps, water aerobics, paddleboarding and kayaking with a buddy." },
  combat: { icon: BoxingGloveIcon, text: "Boxing, kickboxing and martial arts drills. Non-contact unless you both agree." },
  sports: { icon: BasketballIcon, text: "Find someone to play: basketball, tennis, pickleball, golf, climbing and more." },
  dance: { icon: MusicNote01Icon, text: "Zumba, dance cardio and step classes that don't feel like a workout." },
  general: { icon: Activity01Icon, text: "Gym sessions, beginner-friendly, low-impact and home workouts." },
};

/** Every category, A–Z, with an icon, a short description and a link to matching partners. */
export default function Categories() {
  const list = [...ACTIVITY_CATEGORIES].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="mx-auto w-full max-w-[680px] pb-10">
      <NavBar title="Categories" />
      <p className="px-4 text-body text-charcoal-60">Pick a category to find partners for it.</p>
      <ul className="mx-4 mt-4 overflow-hidden rounded-[20px] border border-line">
        {list.map((c, i) => {
          const info = INFO[c.slug];
          return (
            <li key={c.slug} className={i ? "border-t border-line" : ""}>
              <Link href={`/partners?c=${c.slug}`} className="flex items-center gap-4 px-4 py-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line">
                  {info && <HugeiconsIcon icon={info.icon} size={24} strokeWidth={1.6} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{c.name}</span>
                  <span className="mt-0.5 block text-subhead text-charcoal-60">{info?.text}</span>
                  <span className="mt-1 block text-footnote text-charcoal-60">{c.activities.length} activities · Find partners</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-charcoal-30" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
