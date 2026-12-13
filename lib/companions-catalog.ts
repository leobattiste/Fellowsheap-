/**
 * Companionship catalog: 12 categories, 72 activities, all predefined (no custom ones).
 * Students pick activities on their companion profile; everyone picks interests from the same list.
 * Strictly platonic and non-medical. No overnight travel or camping.
 */
export interface ActivityCategory { slug: string; name: string; activities: string[] }

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  { slug: "arts", name: "Arts & Culture", activities: ["Arts & crafts", "Cultural experiences", "Creative workshops", "Museums & galleries", "Photography outings", "Theater & performing arts"] },
  { slug: "dining", name: "Coffee & Dining", activities: ["Coffee shop visits", "Cooking & baking together", "Dining out", "Food & drink tasting", "Food festivals & markets"] },
  { slug: "conversation", name: "Conversations & Companionship", activities: ["Casual conversations", "General companionship", "Language practice", "Motivational conversations", "Regular social check-ins", "Friendly listening"] },
  { slug: "entertainment", name: "Entertainment & Gaming", activities: ["Arcades & amusement centers", "Board games, card games & puzzles", "Escape rooms", "Karaoke", "Movies & television", "Theme parks", "Video gaming"] },
  { slug: "errands", name: "Errands & Shopping", activities: ["Appointment accompaniment", "Everyday errands", "Grocery shopping", "Personal shopping", "Thrift & antique shopping"] },
  { slug: "events", name: "Events & Social Outings", activities: ["Community events", "Concerts & music festivals", "Nightlife outings", "Professional events", "Social gatherings", "Special occasions", "Sporting events"] },
  { slug: "assistance", name: "Everyday Assistance", activities: ["Gardening & plant care", "Home organization", "Laundry assistance", "Light housekeeping", "Meal preparation", "Pet care & companionship"] },
  { slug: "fitness", name: "Fitness & Sports", activities: ["Dancing", "Fitness accountability", "Group fitness classes", "Gym workouts", "Recreational sports", "Running & jogging", "Walking", "Yoga & stretching"] },
  { slug: "outdoors", name: "Outdoors & Recreation", activities: ["Beach outings", "Botanical garden visits", "Cycling", "Fishing", "Hiking & nature walks", "Kayaking & paddleboarding", "Picnics & park visits"] },
  { slug: "studying", name: "Studying & Coworking", activities: ["Coworking sessions", "Library visits", "Personal projects", "Productivity accountability", "Reading together", "Study sessions", "Writing sessions"] },
  { slug: "tech", name: "Technology Assistance", activities: ["Computer assistance", "Digital literacy", "Online services assistance", "Smartphone & tablet assistance", "Social media assistance", "Video calling assistance"] },
  { slug: "travel", name: "Travel & Sightseeing", activities: ["Day trips", "Local exploration", "Local guided tours", "Sightseeing & tourist attractions"] },
];

/** Private-home visits and higher-risk activities. Clients and students see a safety warning before booking or offering them. */
export const FLAGGED_ACTIVITIES = new Set<string>(["Gardening & plant care", "Home organization", "Laundry assistance", "Light housekeeping", "Meal preparation", "Pet care & companionship", "Cooking & baking together", "Nightlife outings", "Appointment accompaniment"]);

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
  "Strictly platonic. No romantic, sexual or intimate activity of any kind.",
  "Non-medical. No medical, nursing or personal-care tasks.",
  "No overnight stays, overnight travel or camping.",
  "Meet in public places when you can. Private-home visits come with a safety warning.",
  "Book and pay in the app. Don't move payments elsewhere.",
];
export const SAFETY_WARNING = "This activity can take place in a private home or carry extra risk. Meet somewhere public first if you can, tell a friend where you'll be and when, keep chats and payments in the app, and leave if anything feels wrong. Report anything unsafe right away.";
