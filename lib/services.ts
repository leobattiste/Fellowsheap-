/** Service catalog for Rent a College Student. Categories are separate from delivery type, pricing and availability. */
/** A main category and the services people search for inside it. `certifiable` subcategories ask whether the student holds a certification or license. */
export interface Category { slug: string; name: string; short: string; subs: string[]; certifiable?: string[] }

/** 20 categories, alphabetical. Students can add their own subcategory; those are reviewed before going live. */
export const CATEGORIES: Category[] = [
  { slug: "automotive", name: "Automotive", short: "Automotive", subs: ["Car washing", "Car detailing", "Basic vehicle maintenance", "Vehicle selling assistance"], certifiable: ["Basic vehicle maintenance"] },
  { slug: "beauty", name: "Beauty & Wellness", short: "Beauty & Wellness", subs: ["Barbering", "Hair care & styling", "Braiding", "Makeup", "Nail care", "Skincare", "Eyebrow & eyelash services", "Massage therapy", "Meditation"], certifiable: ["Barbering", "Hair care & styling", "Braiding", "Makeup", "Nail care", "Skincare", "Eyebrow & eyelash services", "Massage therapy", "Meditation"] },
  { slug: "business", name: "Business & Administrative", short: "Business", subs: ["Virtual assistance", "Administrative assistance", "Data entry", "Research", "Customer support", "Bookkeeping", "Inventory management", "Project management"], certifiable: ["Bookkeeping", "Project management"] },
  { slug: "companionship", name: "Companionship", short: "Companionship", subs: ["Casual conversations", "Dining companionship", "Entertainment companionship", "Event companionship", "Gaming companionship", "Shopping companionship", "Sightseeing & exploration", "Senior companionship", "Virtual companionship", "Shared hobbies & activities"], certifiable: ["Senior companionship"] },
  { slug: "design", name: "Design & Creative", short: "Design & Creative", subs: ["Graphic design", "Brand identity", "Product design", "Web design", "UI/UX design", "Illustration", "Interior design", "Animation & motion design", "3D design", "Arts & crafts"] },
  { slug: "education", name: "Education & Learning", short: "Education", subs: ["Academic tutoring", "Language instruction", "Music instruction", "Art instruction", "Computer instruction", "Test preparation", "Public speaking", "College application guidance", "Career guidance"], certifiable: ["Academic tutoring", "Language instruction", "Test preparation"] },
  { slug: "errands", name: "Errands & Personal Assistance", short: "Errands", subs: ["Grocery shopping", "Personal shopping", "Pickup & delivery", "Personal assistance", "Gift wrapping", "Travel planning", "General errands"] },
  { slug: "events", name: "Events", short: "Events", subs: ["Event planning", "Event setup & cleanup", "Event decoration", "Event staffing", "Event hosting", "Food & beverage service"], certifiable: ["Food & beverage service"] },
  { slug: "fashion", name: "Fashion & Personal Styling", short: "Fashion & Styling", subs: ["Personal styling", "Wardrobe organization", "Clothing alterations", "Clothing customization", "Fashion modeling", "Clothing resale assistance"] },
  { slug: "home", name: "Home & Household", short: "Home & Household", subs: ["House cleaning", "Home organization", "Laundry & ironing", "Furniture assembly", "House sitting", "Cooking & meal preparation", "Household maintenance"], certifiable: ["Cooking & meal preparation", "Household maintenance"] },
  { slug: "marketing", name: "Marketing & Social Media", short: "Marketing", subs: ["Social media management", "Content creation", "Digital marketing", "Email marketing", "Digital advertising", "Search engine optimization", "Community management", "Marketing strategy"], certifiable: ["Digital advertising"] },
  { slug: "moving", name: "Moving & Lifting", short: "Moving & Lifting", subs: ["Moving assistance", "Packing & unpacking", "Loading & unloading", "Furniture moving", "Storage organization"] },
  { slug: "music", name: "Music & Entertainment", short: "Music & Entertainment", subs: ["DJ services", "Musical performances", "Music production", "Songwriting", "Audio production & editing", "Voice acting", "Acting", "Dance performances"] },
  { slug: "pets", name: "Pet Care", short: "Pet Care", subs: ["Dog walking", "Pet sitting", "Pet grooming", "Pet training", "Pet transportation"], certifiable: ["Pet grooming", "Pet training"] },
  { slug: "photo", name: "Photography & Video", short: "Photography & Video", subs: ["Portrait photography", "Event photography", "Product photography", "Commercial photography", "Photo editing", "Videography", "Video editing"], certifiable: ["Commercial photography"] },
  { slug: "sports", name: "Sports & Fitness", short: "Sports & Fitness", subs: ["Personal training", "Sports coaching", "Workout companionship", "Yoga", "Pilates", "Swimming instruction", "Dance instruction"], certifiable: ["Personal training", "Sports coaching", "Yoga", "Pilates", "Swimming instruction", "Dance instruction"] },
  { slug: "tech", name: "Technology", short: "Technology", subs: ["Computer support", "Mobile device support", "Network & Wi-Fi setup", "Smart home setup", "Software support", "Data backup & recovery"], certifiable: ["Computer support", "Network & Wi-Fi setup"] },
  { slug: "dev", name: "Web & Development", short: "Development", subs: ["Website development", "App development", "Software development", "No-code development", "E-commerce development", "Website maintenance", "Software testing", "Automation", "Data analysis"] },
  { slug: "writing", name: "Writing & Translation", short: "Writing & Translation", subs: ["Content writing", "Copywriting", "Creative writing", "Technical writing", "Editing & proofreading", "Resume & cover letter writing", "Translation", "Interpretation", "Transcription"], certifiable: ["Translation", "Interpretation"] },
  { slug: "yard", name: "Yard & Outdoor", short: "Yard & Outdoor", subs: ["Lawn care", "Gardening", "Landscaping", "Yard cleanup", "Pressure washing", "Outdoor maintenance"], certifiable: ["Landscaping"] },
];

export const categoryOf = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
/** True when the subcategory is one of the listed ones (not added by the student). */
export const isListedSub = (category: string, sub: string | null) => !!sub && !!categoryOf(category)?.subs.includes(sub);
/** Whether to ask "Are you certified for this service?" */
export const askCertified = (category: string, sub: string | null) => !!sub && !!categoryOf(category)?.certifiable?.includes(sub);

export type DeliveryType = "in_person" | "remote";
export type PricingType = "hourly" | "fixed";
export const DELIVERY: [DeliveryType, string][] = [["in_person", "In person"], ["remote", "Remote"]];
export const PRICING: [PricingType, string][] = [["hourly", "Hourly"], ["fixed", "Fixed price"]];

/** No platform fee on bookings; students pay a one-time application fee instead. */
export const PLATFORM_FEE_PCT = 0;

export const RULES = [
  "Only lawful, non-sexual services.",
  "Companionship is strictly platonic and meets in public places.",
  "No regulated or dangerous work, and no academic dishonesty, such as doing someone's graded work.",
  "Regulated services need the license or certification the law requires. Broad services like household maintenance exclude licensed work you aren't licensed for.",
  "Subcategories you add yourself are reviewed before they go live.",
];
