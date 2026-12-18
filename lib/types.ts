/** Stripe's connected-account balance. */
export interface PayoutSummary {
  configured: boolean;
  connected: boolean;
  livemode: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  requirementsDue: boolean;
  status: "not_connected" | "restricted" | "pending" | "ready";
  currency: "usd";
  balance: { availableCents: number; pendingCents: number };
  payoutSchedule: { interval: string };
  payouts: { id: string; amountCents: number; currency: string; status: string; arrivalDate: number; createdAt: number }[];
  bank?: { bankName: string; last4: string };
}

/** Anyone shown on the platform: a student, a client, a message partner. */
export interface Person {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  /** Approved partner (ID check + fee) */
  verified: boolean;
}

export type Degree = "associate" | "bachelor" | "master" | "doctorate";
export type AcademicYear = "freshman" | "sophomore" | "junior" | "senior" | "graduate";
/** Profile links. linkedin and portfolio are legacy keys and are no longer shown. */
export interface SocialLinks { instagram?: string; strava?: string; website?: string; linkedin?: string; portfolio?: string }
/** Profile details a person fills in on Edit profile (all optional). */
export interface ProfileDetails {
  major: string | null;
  degree: Degree | null;
  academicYear: AcademicYear | null;
  gradYear: number | null;
  city: string | null;
  state: string | null;
  career: string | null;
  interests: string[];
  languages: string[];
  links: SocialLinks;
}

export interface Me extends ProfileDetails {
  id: string;
  email: string;
  name: string;
  username: string | null;
  bio: string;
  avatarUrl: string | null;
  college: string | null;
  schoolEmail: string | null;
  student: boolean;
  allowRequests: boolean;
  /** Only people you've messaged or booked with see your school, details, links and gallery. */
  isPrivate: boolean;
  isAdmin: boolean;
  payouts: { connected: boolean; enabled: boolean } | null;
  pendingCodeEmail: string | null;
  /** Partner application: ID check status and whether the $49 fee is paid. */
  application: { identity: "none" | "pending" | "verified" | "failed"; identityError: string | null; feePaid: boolean } | null;
  testBilling: boolean;
  prefs: NotificationPrefs;
  unreadNotifications: number;
}

export interface NotificationPrefs { requests: boolean; follows: boolean }

export interface AppNotification {
  id: string;
  kind: "request" | "follow" | "booking" | "review" | "service_approved" | "service_rejected";
  createdAt: string;
  read: boolean;
  amountCents: number | null;
  body: string | null;
  threadId: string | null;
  actor: Person | null;
}

export interface Reaction { userId: string; emoji: string }

export interface Message {
  id: string;
  fromMe: boolean;
  text: string;
  at: string;
  flagged: boolean;
  /** When the other person read it (only meaningful for messages I sent). */
  readAt?: string | null;
  reactions?: Reaction[];
}

export interface Thread {
  id: string;
  peer: Person;
  status: "request" | "accepted" | "declined";
  requestedByMe: boolean;
  unread: number;
  lastAt?: string;
  lastText?: string;
  lastFromMe?: boolean;
  messages: Message[];
  loaded: boolean;
}

export interface PublicProfile extends Person, ProfileDetails {
  bio: string;
  college: string | null;
  joined: string;
  allowRequests: boolean;
  /** Private profile, and you can't see the private parts. */
  limited: boolean;
  followers: number;
  following: number;
  iFollow: boolean;
}
