export type MeetingType = "in_person" | "video" | "voice";

export type ActivityId =
  | "conversation" | "food" | "exploration" | "events" | "fitness" | "outdoors"
  | "arts" | "gaming" | "language" | "learning" | "shopping" | "everyday";

export interface Activity {
  id: ActivityId;
  name: string;
  blurb: string;
  icon: string; // lucide icon name
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string; // ISO
  activity?: ActivityId;
}

export interface Fellow {
  id: string;
  displayName: string; // First name + last initial
  age: number;
  city: string;
  state: string;
  photoUrl?: string | null;
  tone: number; // portrait palette index when no photo
  about: string;
  languages: string[];
  interests: string[];
  activities: ActivityId[];
  meeting: MeetingType[];
  rateInPerson: number;
  rateOnline: number;
  minHours: number;
  noticeHours: number;
  travelMiles: number;
  boundaries: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  joined: string; // ISO
  distanceMi?: number;
  availability: number[]; // weekdays 0-6
  hours: [number, number]; // e.g. [10, 20]
  reviews: Review[];
}

export type BookingStatus = "requested" | "confirmed" | "completed" | "declined" | "cancelled";

export interface Booking {
  id: string;
  fellowId: string;
  meeting: MeetingType;
  date: string; // ISO date-time
  hours: number;
  activity: ActivityId;
  note: string;
  location?: string;
  rate: number;
  total: number;
  status: BookingStatus;
  reviewed?: boolean;
  createdAt: string;
}

export interface Message {
  id: string;
  from: "me" | "them" | "system";
  text: string;
  at: string;
  bookingId?: string;
}

export interface Conversation {
  id: string;
  fellowId: string;
  messages: Message[];
  unread: number;
  blocked?: boolean;
}

export interface Me {
  id: string;
  name: string;
  email: string;
  city: string;
  verified: boolean;
  membership: null | { plan: "monthly" | "annual"; since: string; renews: string };
  isFellow: boolean;
  fellowHidden: boolean;
}
