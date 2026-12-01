import type { Activity, Fellow } from "./types";

export const ACTIVITIES: Activity[] = [
  { id: "conversation", name: "Conversation", blurb: "Casual talks and meaningful discussions", icon: "MessagesSquare" },
  { id: "food", name: "Food & Drinks", blurb: "Coffee shops and dining out", icon: "Coffee" },
  { id: "exploration", name: "Local Exploration", blurb: "Sightseeing and discovering new places", icon: "Compass" },
  { id: "events", name: "Events", blurb: "Concerts, festivals and social gatherings", icon: "Ticket" },
  { id: "fitness", name: "Sports & Fitness", blurb: "Gym sessions, running and sports", icon: "Dumbbell" },
  { id: "outdoors", name: "Outdoors", blurb: "Walking, hiking and outdoor activities", icon: "Trees" },
  { id: "arts", name: "Arts & Culture", blurb: "Museums, galleries and creative activities", icon: "Palette" },
  { id: "gaming", name: "Gaming", blurb: "Video games and board games", icon: "Gamepad2" },
  { id: "language", name: "Language & Culture", blurb: "Language practice and cultural exchange", icon: "Languages" },
  { id: "learning", name: "Learning", blurb: "Reading, studying and exploring interests", icon: "BookOpen" },
  { id: "shopping", name: "Shopping", blurb: "Shopping and visiting local markets", icon: "ShoppingBag" },
  { id: "everyday", name: "Everyday Companionship", blurb: "Spending time together casually", icon: "Sun" },
];

export const activityName = (id: string) => ACTIVITIES.find((a) => a.id === id)?.name ?? id;

const d = (daysAgo: number) => new Date(Date.now() - daysAgo * 864e5).toISOString();

export const DEMO_FELLOWS: Fellow[] = [
  {
    id: "jordan-m", displayName: "Jordan M.", age: 29, city: "Orlando", state: "FL", tone: 0,
    about: "Session guitarist by night, trail walker by morning. I know every open-mic in Orlando and I'm happy to bring you along, or just talk records over coffee in Mills 50.",
    languages: ["English", "Spanish"], interests: ["Live music", "Vinyl", "Hiking", "Coffee"],
    activities: ["events", "outdoors", "conversation", "food"], meeting: ["in_person", "video", "voice"],
    rateInPerson: 25, rateOnline: 15, minHours: 1, noticeHours: 12, travelMiles: 15,
    boundaries: "Public places only. No alcohol-centered meetups before 6pm.",
    verified: true, rating: 4.9, reviewCount: 38, joined: d(140), distanceMi: 2.4,
    availability: [0, 3, 4, 5, 6], hours: [9, 21],
    reviews: [
      { id: "r1", author: "Priya S.", rating: 5, text: "Took me to two venues I'd never have found on my own. Easy to talk to, and on time.", date: d(6), activity: "events" },
      { id: "r2", author: "Daniel K.", rating: 5, text: "Great morning walk around Lake Eola. Felt like catching up with an old friend.", date: d(21), activity: "outdoors" },
    ],
  },
  {
    id: "alex-r", displayName: "Alex R.", age: 34, city: "Tampa", state: "FL", tone: 1,
    about: "Painter and part-time museum docent. I love slow afternoons in galleries and conversations that wander. Ask me about the Dalí Museum's back rooms.",
    languages: ["English", "Portuguese"], interests: ["Painting", "Museums", "Film", "Philosophy"],
    activities: ["arts", "conversation", "learning"], meeting: ["in_person", "video"],
    rateInPerson: 30, rateOnline: 20, minHours: 2, noticeHours: 24, travelMiles: 20,
    boundaries: "Meetups at museums, cafés or parks.",
    verified: true, rating: 4.8, reviewCount: 22, joined: d(220), distanceMi: 84,
    availability: [1, 2, 5, 6], hours: [11, 19],
    reviews: [
      { id: "r3", author: "Marcus L.", rating: 5, text: "Knows so much about art without ever being pretentious.", date: d(12), activity: "arts" },
    ],
  },
  {
    id: "maya-t", displayName: "Maya T.", age: 26, city: "Orlando", state: "FL", tone: 2,
    about: "Marathoner and very patient running partner. Whether it's your first 5K or you just want company on the West Orange Trail, I'll match your pace.",
    languages: ["English"], interests: ["Running", "Yoga", "Meal prep", "Podcasts"],
    activities: ["fitness", "outdoors", "everyday"], meeting: ["in_person", "video"],
    rateInPerson: 22, rateOnline: 12, minHours: 1, noticeHours: 8, travelMiles: 10,
    boundaries: "Daylight sessions for outdoor runs.",
    verified: true, rating: 5.0, reviewCount: 41, joined: d(300), distanceMi: 5.1,
    availability: [0, 1, 2, 3, 4, 6], hours: [6, 18],
    reviews: [
      { id: "r4", author: "Hannah W.", rating: 5, text: "Got me through my first 10K. Encouraging without being pushy.", date: d(3), activity: "fitness" },
    ],
  },
  {
    id: "kenji-o", displayName: "Kenji O.", age: 31, city: "Online", state: "", tone: 3,
    about: "Native Japanese speaker based in Florida. Relaxed conversation practice, anime and manga recommendations, or a co-op game night.",
    languages: ["Japanese", "English"], interests: ["Japanese", "Board games", "JRPGs", "Cooking"],
    activities: ["language", "gaming", "conversation"], meeting: ["video", "voice"],
    rateInPerson: 0, rateOnline: 18, minHours: 1, noticeHours: 4, travelMiles: 0,
    boundaries: "Online sessions only.",
    verified: true, rating: 4.9, reviewCount: 57, joined: d(410),
    availability: [0, 1, 2, 3, 4, 5, 6], hours: [17, 23],
    reviews: [
      { id: "r5", author: "Sofia R.", rating: 5, text: "My conversation confidence went way up after four sessions.", date: d(9), activity: "language" },
    ],
  },
  {
    id: "rosa-g", displayName: "Rosa G.", age: 52, city: "Winter Park", state: "FL", tone: 4,
    about: "Retired librarian, lifelong Winter Park local. Farmers market Saturdays, book talk, and the best brunch spots on Park Avenue.",
    languages: ["English", "Spanish"], interests: ["Books", "Markets", "Gardening", "History"],
    activities: ["shopping", "learning", "food", "exploration"], meeting: ["in_person", "voice"],
    rateInPerson: 20, rateOnline: 12, minHours: 2, noticeHours: 24, travelMiles: 8,
    boundaries: "Daytime meetups.",
    verified: true, rating: 4.9, reviewCount: 19, joined: d(95), distanceMi: 7.8,
    availability: [2, 4, 6], hours: [9, 15],
    reviews: [
      { id: "r6", author: "Ethan B.", rating: 5, text: "New to Orlando and Rosa made Winter Park feel like home.", date: d(15), activity: "exploration" },
    ],
  },
  {
    id: "devon-a", displayName: "Devon A.", age: 27, city: "Orlando", state: "FL", tone: 5,
    about: "Board game café regular and tabletop GM. I'll teach you anything from Catan to Gloomhaven, or keep you company at a con.",
    languages: ["English"], interests: ["Tabletop", "Comics", "Theme parks", "Trivia"],
    activities: ["gaming", "events", "everyday"], meeting: ["in_person", "video", "voice"],
    rateInPerson: 24, rateOnline: 14, minHours: 2, noticeHours: 12, travelMiles: 20,
    boundaries: "Public venues and cafés.",
    verified: false, rating: 4.7, reviewCount: 11, joined: d(20), distanceMi: 3.3,
    availability: [4, 5, 6, 0], hours: [12, 23],
    reviews: [],
  },
  {
    id: "amara-n", displayName: "Amara N.", age: 38, city: "Orlando", state: "FL", tone: 6,
    about: "Food writer who eats her way through every new opening. Let's split plates on International Drive or find the city's best pupusas.",
    languages: ["English", "French", "Igbo"], interests: ["Food", "Travel", "Writing", "Wine"],
    activities: ["food", "exploration", "conversation", "language"], meeting: ["in_person", "video"],
    rateInPerson: 35, rateOnline: 20, minHours: 2, noticeHours: 48, travelMiles: 25,
    boundaries: "Restaurant meetups; members pay their own meal.",
    verified: true, rating: 4.8, reviewCount: 30, joined: d(180), distanceMi: 6.2,
    availability: [3, 4, 5, 6], hours: [11, 21],
    reviews: [
      { id: "r7", author: "Leah P.", rating: 5, text: "Best food tour I've done, and I live here.", date: d(30), activity: "food" },
    ],
  },
  {
    id: "sam-w", displayName: "Sam W.", age: 45, city: "Online", state: "", tone: 7,
    about: "Former high school teacher. Good listener, better question-asker. Weekly check-in calls, study accountability, or a long chat about whatever's on your mind.",
    languages: ["English"], interests: ["History", "Chess", "Science", "Writing"],
    activities: ["conversation", "learning", "everyday"], meeting: ["video", "voice"],
    rateInPerson: 0, rateOnline: 16, minHours: 1, noticeHours: 6, travelMiles: 0,
    boundaries: "Companionship, not counseling or therapy.",
    verified: true, rating: 4.9, reviewCount: 64, joined: d(500),
    availability: [1, 2, 3, 4, 5], hours: [8, 20],
    reviews: [
      { id: "r8", author: "Chris M.", rating: 5, text: "Our weekly calls are a highlight. Thoughtful and genuinely curious.", date: d(2), activity: "conversation" },
    ],
  },
];

export const PRICING = {
  monthly: { price: 9.99, label: "Monthly", period: "month" },
  annual: { price: 79.99, label: "Annual", period: "year" },
} as const;
