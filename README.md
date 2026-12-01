# Fellowsheap

**Good company, on your terms.** A platonic social marketplace for booking companionship, conversation and shared activities, in person or online.

A mobile-first Next.js web app built to feel like a native iPhone app: large collapsing titles, a floating glass tab bar, bottom sheets with drag-to-dismiss, inset grouped lists, segmented controls and switches. On desktop it renders inside an iPhone frame with a Dynamic Island.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

With no environment variables it runs in **demo mode**: eight sample Fellows, and everything you do (saves, bookings, messages, membership, your listing) persists in the browser.

## Screens

| Area | Routes |
| --- | --- |
| Onboarding | `/welcome`, `/sign-in` |
| Discover | `/discover` (search, In person / Online, activity chips, filters, sort) |
| Fellow profile + booking | `/fellow/[id]` (booking sheet, membership paywall, report/block) |
| Saved | `/saved` |
| Bookings | `/bookings` (upcoming/past, detail sheet, cancel, reviews, share with a trusted contact) |
| Messages | `/messages`, `/messages/[id]` (booking cards in thread, off-platform/solicitation warnings) |
| Profile | `/profile`, `/profile/membership`, `/profile/account` (ID verification), `/profile/notifications`, `/profile/safety` |
| Fellow side | `/dashboard`, `/dashboard/listing` (rates, availability, rules, boundaries) |
| Admin | `/admin` (overview, listing approval, moderation queue) |
| Legal | `/legal/guidelines`, `/legal/terms`, `/legal/privacy` |

## Connect Supabase

1. Create a project and run `supabase/migrations/20261201000000_init.sql` (SQL editor or `supabase db push`).
2. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key.
3. Restart. Discover reads from the `fellow_directory` view once approved listings exist; sign-in uses Supabase Auth; saves, bookings, messages, reviews and listings write through RLS-protected tables and RPCs.

The schema covers profiles, memberships, Fellow listings, activities, bookings (rate enforced server-side), reviews (completed bookings only), conversations/messages (members start threads, Fellows reply free), saved Fellows, blocks, reports, safety check-ins and a photo bucket.

## Before taking real money

- **Stripe Billing / Connect** — get explicit approval for the business model first. Membership and payouts are stubbed (“test mode”) in the UI until then.
- **Identity verification** — the verify flow is a placeholder for Stripe Identity or similar.
- **Moderation** — messages are pattern-flagged in SQL; add OpenAI Moderation (or similar) in an edge function.
- Legal review, liability insurance, cancellation/refund policy and dispute procedures.

## Stack

Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase · lucide icons · deploys on Vercel.
