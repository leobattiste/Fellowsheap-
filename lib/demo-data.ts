import type { CampaignDetail, Person, Thread } from "./types";

/* Fictional sample data. Used only in preview mode (no database keys). */

const ago = (days: number, hours = 0) => new Date(Date.now() - days * 864e5 - hours * 36e5).toISOString();

const people: Record<string, Person> = {
  jaylen: { id: "u-jaylen", name: "Jaylen Brooks", username: "jaylenb", avatarUrl: null, verified: true },
  maria: { id: "u-maria", name: "Maria Delgado", username: "mariad", avatarUrl: null, verified: true },
  priya: { id: "u-priya", name: "Priya Nair", username: "priyan", avatarUrl: null, verified: true },
  tom: { id: "u-tom", name: "Tom Okafor", username: "tomo", avatarUrl: null, verified: true },
  ana: { id: "u-ana", name: "Ana Souza", username: "anas", avatarUrl: null, verified: true },
  dee: { id: "u-dee", name: "Deandra Hill", username: "deehill", avatarUrl: null, verified: true },
  sam: { id: "u-sam", name: "Sam Reyes", username: "samreyes", avatarUrl: null, verified: false },
};

const base = { coverUrl: null, photos: [], status: "active" as const, reviewNote: null, closedAt: null, studentBio: "" };

export const DEMO_CAMPAIGNS: CampaignDetail[] = [
  {
    ...base, id: "c-groceries", title: "Help me afford groceries this month", category: "food", college: "Valencia College", location: "Orlando, FL",
    goalCents: 20000, raisedCents: 12000, supporters: 7, createdAt: ago(4), student: people.jaylen, studentCollege: "Valencia College",
    studentBio: "Nursing student, first in my family at college.",
    description: "I'm a second-year nursing student working 20 hours a week. My hours were cut this month and I'm short on groceries until my next paycheck. $200 covers four weeks of basic groceries so I can keep my focus on clinicals and exams.",
    updates: [{ id: "u1", body: "Thank you all so much. I picked up groceries for the next two weeks today. I'll post again when I hit the goal.", photoUrl: null, createdAt: ago(1) }],
    recent: [
      { id: "d1", name: "Sam Reyes", username: "samreyes", amountCents: 2500, message: "You've got this. Good luck on clinicals!", createdAt: ago(1, 3) },
      { id: "d2", name: null, username: null, amountCents: 5000, message: null, createdAt: ago(2) },
      { id: "d3", name: "Linda K.", username: null, amountCents: 1000, message: "Rooting for you.", createdAt: ago(3) },
    ],
  },
  {
    ...base, id: "c-rent", title: "Help me cover my rent", category: "housing", college: "University of Central Florida", location: "Orlando, FL",
    goalCents: 75000, raisedCents: 30000, supporters: 11, createdAt: ago(6), student: people.maria, studentCollege: "University of Central Florida",
    description: "My roommate moved out with two weeks' notice and I'm covering the full rent for December while I find someone new. $750 is the gap between what I can pay and what's due on the 1st. I study engineering and work at the campus library.",
    updates: [], recent: [{ id: "d4", name: null, username: null, amountCents: 10000, message: "Hang in there.", createdAt: ago(2) }],
  },
  {
    ...base, id: "c-laptop", title: "Replace my broken laptop before finals", category: "technology", college: "Seminole State College", location: "Sanford, FL",
    goalCents: 45000, raisedCents: 38500, supporters: 19, createdAt: ago(9), student: people.priya, studentCollege: "Seminole State College",
    description: "My laptop screen cracked and the repair costs more than a refurbished replacement. I need it for online coursework and two finals that are taken on a computer. $450 buys a refurbished laptop with a warranty.",
    updates: [{ id: "u2", body: "Almost there! I've ordered the refurbished model and will share a photo when it arrives.", photoUrl: null, createdAt: ago(2) }], recent: [],
  },
  {
    ...base, id: "c-bus", title: "Monthly bus pass to get to class", category: "transportation", college: "Valencia College", location: "Kissimmee, FL",
    goalCents: 5000, raisedCents: 1500, supporters: 2, createdAt: ago(2), student: people.tom, studentCollege: "Valencia College",
    description: "My car broke down and I can't afford the repair right now. A monthly LYNX pass gets me to class and to work. $50 covers one month while I save for the repair.",
    updates: [], recent: [],
  },
  {
    ...base, id: "c-books", title: "Textbooks for my spring semester", category: "books", college: "University of Central Florida", location: "Orlando, FL",
    goalCents: 32000, raisedCents: 9000, supporters: 4, createdAt: ago(3), student: people.ana, studentCollege: "University of Central Florida",
    description: "Three of my spring classes require access codes that can't be bought used. $320 covers the codes for chemistry, biology and statistics so I can start the semester on time.",
    updates: [], recent: [],
  },
  {
    ...base, id: "c-childcare", title: "After-school care for my daughter during exams", category: "childcare", college: "Rollins College", location: "Winter Park, FL",
    goalCents: 60000, raisedCents: 42000, supporters: 15, createdAt: ago(12), student: people.dee, studentCollege: "Rollins College",
    description: "I'm a single mom finishing my degree in the evening program. Exam week means extra study sessions, and after-school care for those two weeks costs $600. Every bit helps me finish strong.",
    updates: [], recent: [],
  },
];

export const DEMO_THREADS: Thread[] = [
  {
    id: "t-jaylen", peer: people.jaylen, status: "accepted", requestedByMe: true, unread: 1, loaded: true,
    messages: [
      { id: "m1", fromMe: true, text: "Hi Jaylen, I was a nursing student too. Happy to share study tips for clinicals if that helps.", at: ago(2, 5), flagged: false, readAt: ago(2, 4), reactions: [{ userId: "u-jaylen", emoji: "🙏" }] },
      { id: "m2", fromMe: false, text: "That would help a lot, thank you! What helped you most with care plans?", at: ago(1, 20), flagged: false },
    ],
  },
  {
    id: "t-sam", peer: people.sam, status: "request", requestedByMe: false, unread: 1, loaded: true,
    messages: [{ id: "m3", fromMe: false, text: "Saw your profile, are you also at UCF?", at: ago(0, 6), flagged: false }],
  },
];
