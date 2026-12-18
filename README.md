# fittte

fittte is a marketplace where ID-verified partners list services and clients book and pay them in the app. Payments run through Stripe Connect; partners keep the full booking amount.

## Local development

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Without Supabase credentials, the app runs a fictional preview with local browser data. The Payouts preview cannot charge or withdraw money.

For real integration testing, use separate Stripe sandbox credentials and a development Supabase database. Apply all migrations in `supabase/migrations` before testing bookings. Do not point sandbox testing at production data.

## Stripe integration

See [the integration plan and setup guide](docs/stripe-integration.md) for account onboarding, webhook configuration and payout tools. Booking payments are charged when a partner accepts a request and paid out when the client marks the job complete.

The earlier fundraising feature (campaigns and donations) was removed in December 2026; its database tables are kept read-only in the `archive` schema.

## Validation

```sh
npm test
npx tsc --noEmit
npm run build
npm run check:secrets
```

The tests use mocked Stripe services and a local PostgreSQL engine to verify payment authorization, recording, retries, refunds, disputes, privacy, environment isolation and ledger retention. They do not move real funds.

To enable the included key-checking commit hook:

```sh
git config core.hooksPath .githooks
```

## Stack

Next.js 15, React 19, TypeScript, Stripe Checkout and Connect, Supabase Auth/Postgres, Vercel.

Booking emails use RESEND_API_KEY, RESEND_FROM (a verified sender) and NEXT_PUBLIC_SITE_URL. NEXT_PUBLIC_SUPPORT_EMAIL overrides the existing support mailbox. Set CRON_SECRET and enable the ten-minute booking-updates schedule on your hosting plan. Subscribe the Stripe platform webhook to payment_intent.succeeded for weekly charge recovery. Apply all migrations before enabling these jobs. The job retries pending settlements and delivers queued mail. After 72 hours without confirmation it opens a support case for review. Existing availability without a time zone uses America/New_York; partners should confirm their schedule zone when editing.

For the browser booking suite, build in preview mode with Supabase credentials unset, install Chromium via `npx playwright install chromium`, then run `npm run test:browser`. These tests simulate acceptance and payment on the device.
