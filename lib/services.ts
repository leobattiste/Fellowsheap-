/** Service catalog for Rent a College Student. Categories are separate from delivery type, pricing and availability. */
export interface Category { slug: string; name: string; short: string; subs: string[] }

export const CATEGORIES: Category[] = [
  { slug: "companionship", name: "Companionship", short: "Companionship", subs: ["Casual conversations", "Coffee & dining", "Movies & entertainment", "Shopping together", "Social outings", "Event companionship", "Gaming together", "Walking together", "Workout companionship", "Exploring & sightseeing", "Hobbies & shared interests", "Senior companionship (non-medical)", "Virtual companionship"] },
  { slug: "home", name: "Home & Household", short: "Home & Household", subs: ["House cleaning", "Home organization", "Laundry & folding", "Dishwashing", "Furniture assembly", "Home decoration", "House sitting", "Garage organization", "Basic household assistance"] },
  { slug: "yard", name: "Yard & Outdoor", short: "Yard & Outdoor", subs: ["Lawn mowing", "Gardening", "Watering plants", "Leaf removal", "Yard cleanup", "Outdoor furniture assembly", "Car washing", "Basic outdoor maintenance"] },
  { slug: "errands", name: "Errands & Personal Assistance", short: "Errands", subs: ["Grocery shopping", "Personal shopping", "Package pickups", "Returns & exchanges", "Waiting in line", "Gift shopping", "Gift wrapping", "Appointment scheduling", "Personal organization", "General errands"] },
  { slug: "moving", name: "Moving & Lifting", short: "Moving & Lifting", subs: ["Moving assistance", "Packing & unpacking", "Loading & unloading", "Furniture rearrangement", "Dorm room moving", "Storage organization", "Donation drop-offs"] },
  { slug: "pets", name: "Pet Care", short: "Pet Care", subs: ["Dog walking", "Pet sitting", "Pet feeding", "Pet companionship", "Pet transportation", "Basic pet grooming", "Pet cleanup"] },
  { slug: "education", name: "Education & Learning", short: "Education", subs: ["Academic tutoring", "Language lessons", "Language practice", "Music lessons", "Art lessons", "Computer lessons", "Study assistance", "Test preparation", "Public speaking practice", "Homework guidance", "Reading assistance"] },
  { slug: "tech", name: "Technology", short: "Technology", subs: ["Computer setup", "Computer troubleshooting", "Smartphone assistance", "Software installation", "Printer setup", "Wi-Fi assistance", "Smart home setup", "File organization", "Digital literacy", "General tech support"] },
  { slug: "design", name: "Design & Creative", short: "Design & Creative", subs: ["Graphic design", "Logo design", "Brand identity", "Web design", "UI/UX design", "Illustration", "Presentation design", "Flyer & poster design", "Social media graphics", "Arts & crafts"] },
  { slug: "photo", name: "Photography & Video", short: "Photography & Video", subs: ["Portrait photography", "Event photography", "Product photography", "Graduation photography", "Lifestyle photography", "Photo editing", "Photo retouching", "Videography", "Video editing", "Content creation", "Audio editing"] },
  { slug: "writing", name: "Writing & Translation", short: "Writing", subs: ["Content writing", "Copywriting", "Blog writing", "Proofreading", "Editing", "Resume writing", "Transcription", "Translation", "Creative writing", "Document formatting"] },
  { slug: "dev", name: "Web & Development", short: "Development", subs: ["Website development", "Website maintenance", "WordPress assistance", "No-code development", "App development", "Programming assistance", "Website testing", "Automation", "Spreadsheet development", "Data visualization"] },
  { slug: "business", name: "Business & Administrative", short: "Business", subs: ["Virtual assistance", "Data entry", "Online research", "Market research", "Social media management", "Email management", "Customer support", "Inventory assistance", "Document organization", "Appointment management", "Product listing", "General office assistance"] },
  { slug: "events", name: "Events", short: "Events", subs: ["Event setup", "Event cleanup", "Event registration", "Guest assistance", "Event decoration", "Event coordination", "Food serving", "Promotional assistance", "Ticket checking", "General event staffing"] },
  { slug: "other", name: "Other", short: "Other", subs: [] },
];

export const categoryOf = (slug: string) => CATEGORIES.find((c) => c.slug === slug);

export type DeliveryType = "in_person" | "remote";
export type PricingType = "hourly" | "fixed";
export const DELIVERY: [DeliveryType, string][] = [["in_person", "In person"], ["remote", "Remote"]];
export const PRICING: [PricingType, string][] = [["hourly", "Hourly"], ["fixed", "Fixed price"]];
export const SORTS = [["recommended", "Recommended"], ["nearest", "Nearest"], ["price", "Lowest price"], ["rating", "Highest rated"], ["new", "Recently joined"]] as const;

/** No platform fee on bookings; students pay a one-time application fee instead. */
export const PLATFORM_FEE_PCT = 0;

export const RULES = [
  "Only lawful, non-sexual services.",
  "Companionship is strictly platonic and meets in public places.",
  "No regulated or dangerous work, and no academic dishonesty, such as doing someone's graded work.",
  "Services listed under Other are reviewed before they go live.",
];
