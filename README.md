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

## Supabase

Connected to the `fellowsheap` project (`rizfgfptsdeihozgwgee`). Copy `.env.example` to `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=https://rizfgfptsdeihozgwgee.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
```

With keys set the app runs in **live mode**: Supabase Auth, the Fellow directory, saves, bookings, realtime messaging, reviews, listings and photo uploads all use the database. Without keys it runs in **demo mode** on local sample data.

- Schema: `supabase/migrations/` (already applied). All writes that matter go through RPCs or RLS, so prices come from the listing, listings need admin approval, users can't verify themselves, and members can't change booking status directly.
- Sample Fellows: `supabase/seed.sql` (already loaded, flagged `sample`). Remove before launch:
  `delete from auth.users where id in (select id from public.fellows where sample);`
- Test billing: memberships and ID verification start without Stripe while `app_settings.test_billing` is true. Before launch: `update app_settings set test_billing = false;`
- Make yourself admin after signing up: `update profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');`
- Auth settings: set the Site URL and redirect URLs (your Vercel domain, plus `/discover` and `/reset-password`) under Authentication → URL Configuration.

## Before taking real money

- **Stripe Billing / Connect** — get explicit approval for the business model first. Membership and payouts are stubbed (“test mode”) in the UI until then.
- **Identity verification** — the verify flow is a placeholder for Stripe Identity or similar.
- **Moderation** — messages are pattern-flagged in SQL; add OpenAI Moderation (or similar) in an edge function.
- Legal review, liability insurance, cancellation/refund policy and dispute procedures.

## Stack

Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase · lucide icons · deploys on Vercel.
