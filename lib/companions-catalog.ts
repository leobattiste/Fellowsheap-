/**
 * Rent a gym partner catalog: 5 categories, 31 workouts and sports, all predefined (no custom ones).
 * Partners pick activities on their partner profile; everyone picks interests from the same list.
 * Partners train alongside you; they aren't personal trainers and give no medical advice.
 */
export interface ActivityCategory { slug: string; name: string; activities: string[] }

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  { slug: "cardio", name: "Cardio & Endurance", activities: ["Cardio machines", "Cycling & spin", "Rowing", "Running & jogging", "Walking"] },
  { slug: "classes", name: "Classes & Mobility", activities: ["Group fitness classes", "Pilates", "Stretching & mobility", "Yoga"] },
  { slug: "gym", name: "Gym Training", activities: ["Bodybuilding", "Calisthenics", "Full-body workouts", "HIIT & circuits", "Leg day", "Olympic lifting", "Powerlifting", "Spotting", "Strength training", "Upper-body workouts"] },
  { slug: "accountability", name: "Motivation & Accountability", activities: ["Accountability check-ins", "First-time gym buddy", "Workout planning"] },
  { slug: "sports", name: "Sports & Outdoors", activities: ["Basketball", "Boxing & kickboxing", "Climbing & bouldering", "Hiking", "Pickleball", "Soccer", "Swimming laps", "Tennis", "Volleyball"] },
];

/** Higher-injury-risk activities. Clients and partners see a safety note before booking or offering them. */
export const FLAGGED_ACTIVITIES = new Set<string>(["Olympic lifting", "Powerlifting", "Spotting", "Boxing & kickboxing", "Climbing & bouldering", "Swimming laps"]);

export const LANGUAGES: string[] = ["American Sign Language", "Amharic", "Arabic", "Bengali", "Cantonese", "Dutch", "English", "French", "German", "Greek", "Gujarati", "Haitian Creole", "Hebrew", "Hindi", "Igbo", "Indonesian", "Italian", "Jamaican Patois", "Japanese", "Korean", "Mandarin", "Nepali", "Persian", "Polish", "Portuguese", "Punjabi", "Russian", "Somali", "Spanish", "Swahili", "Tagalog", "Tamil", "Telugu", "Thai", "Turkish", "Ukrainian", "Urdu", "Vietnamese", "Yoruba"];

export type Method = "in_person" | "video" | "audio";
export const METHODS: { value: Method; label: string }[] = [
  { value: "in_person", label: "In person" }, { value: "video", label: "Video call" }, { value: "audio", label: "Audio call" },
];
export const METHOD_LABEL: Record<Method, string> = { in_person: "In person", video: "Video call", audio: "Audio call" };

export const categoryOf = (slug: string) => ACTIVITY_CATEGORIES.find((c) => c.slug === slug);
export const categoryOfActivity = (activity: string) => ACTIVITY_CATEGORIES.find((c) => c.activities.includes(activity));
export const ALL_ACTIVITIES = ACTIVITY_CATEGORIES.flatMap((c) => c.activities);

export const RULES = [
  "Partners train alongside you. They aren't personal trainers and don't give medical, injury or diet advice.",
  "Train within your limits. Warm up, use safety bars and collars, and stop if anything hurts.",
  "Strictly platonic. No romantic or sexual activity of any kind.",
  "Meet at a gym, park or other public place.",
  "Book and pay in the app. Gym fees, guest passes and day passes are each person's own.",
];
export const SAFETY_WARNING = "This activity carries a higher risk of injury. Warm up first, lift or play within your limits, use spotters, safety bars, collars and protective gear, and stop if anything hurts. Your partner is a training buddy, not a certified trainer, coach or lifeguard.";
