export type MeetingType = "in_person" | "video" | "voice";

export type ActivityId =
  | "conversation" | "food" | "exploration" | "events" | "fitness" | "outdoors"
  | "arts" | "gaming" | "language" | "learning" | "shopping" | "everyday";

export interface Activity {
  id: ActivityId;
  name: string;
  blurb: string;
  icon: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  activity?: ActivityId;
}

export interface Fellow {
  id: string;
  displayName: string;
  age: number;
  city: string;
  state: string;
  photoUrl?: string | null;
  gallery?: string[];
  tone: number;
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
  joined: string;
  distanceMi?: number;
  availability: number[];
  hours: [number, number];
  reviews: Review[];
  approved?: boolean;
  hidden?: boolean;
}

/** The other person in a booking or conversation. */
export interface Peer {
  id: string;
  name: string;
  photoUrl?: string | null;
  tone: number;
}

export type Role = "member" | "fellow"; // which side *I* am on

export type BookingStatus = "requested" | "confirmed" | "completed" | "declined" | "cancelled";

export interface Booking {
  id: string;
  role: Role;
  peer: Peer;
  fellowId: string;
  meeting: MeetingType;
  date: string;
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
  role: Role;
  peer: Peer;
  messages: Message[];
  loaded: boolean;
  unread: number;
  lastAt?: string;
  lastText?: string;
  lastFrom?: Message["from"];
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
  isAdmin: boolean;
}
