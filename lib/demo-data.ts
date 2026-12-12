import type { Person, Thread } from "./types";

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
