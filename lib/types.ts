export type CategoryId =
  | "food" | "housing" | "utilities" | "transportation" | "tuition" | "books"
  | "technology" | "health" | "personal_care" | "clothing" | "childcare" | "emergency";

export type CampaignStatus = "draft" | "pending" | "active" | "rejected" | "closed";

export type DonationConfirmation = "confirmed" | "pending" | "failed";

/** Stripe's connected-account balance, separate from gross campaign totals. */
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

/** Anyone shown on the platform: a student, a supporter, a message partner. */
export interface Person {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  /** Verified college student */
  verified: boolean;
}

export interface Campaign {
  id: string;
  title: string;
  category: CategoryId;
  description: string;
  goalCents: number;
  raisedCents: number;
  supporters: number;
  coverUrl: string | null;
  photos: string[];
  college: string;
  location: string;
  status: CampaignStatus;
  reviewNote: string | null;
  createdAt: string;
  closedAt: string | null;
  student: Person;
}

export interface CampaignUpdate {
  id: string;
  body: string;
  photoUrl: string | null;
  createdAt: string;
}

export interface Supporter {
  id: string;
  /** null when the donor chose to stay anonymous */
  name: string | null;
  username: string | null;
  amountCents: number;
  message: string | null;
  createdAt: string;
}

export interface CampaignDetail extends Campaign {
  updates: CampaignUpdate[];
  recent: Supporter[];
  studentCollege: string | null;
  studentBio: string;
}

export type Degree = "associate" | "bachelor" | "master" | "doctorate";
export type AcademicYear = "freshman" | "sophomore" | "junior" | "senior" | "graduate";
export interface SocialLinks { linkedin?: string; website?: string; portfolio?: string }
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
  isAdmin: boolean;
  payouts: { connected: boolean; enabled: boolean } | null;
  pendingCodeEmail: string | null;
  testBilling: boolean;
  prefs: NotificationPrefs;
  unreadNotifications: number;
}

export interface NotificationPrefs { donations: boolean; requests: boolean; follows: boolean; updates: boolean }

export interface AppNotification {
  id: string;
  kind: "donation" | "approved" | "rejected" | "request" | "follow" | "update" | "booking" | "review" | "service_approved" | "service_rejected";
  createdAt: string;
  read: boolean;
  amountCents: number | null;
  body: string | null;
  threadId: string | null;
  campaignId: string | null;
  campaignTitle: string | null;
  actor: Person | null;
}

export interface MyDonation {
  id: string; amountCents: number; tipCents: number; anonymous: boolean; message: string | null; test: boolean; createdAt: string;
  campaign: { id: string; title: string; category: CategoryId; coverUrl: string | null; status: CampaignStatus };
  student: Person;
}

/** Someone who supported my campaigns. id "anonymous" groups anonymous gifts. */
export interface MySupporter { id: string; person: Person | null; totalCents: number; count: number; lastAt: string; lastMessage: string | null }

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
  followers: number;
  following: number;
  iFollow: boolean;
  supported: number;
  campaigns: Campaign[];
}

export interface CampaignInput {
  title: string;
  category: CategoryId;
  description: string;
  goalCents: number;
  coverUrl: string | null;
  photos: string[];
  college: string;
  location: string;
}
