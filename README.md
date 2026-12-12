# Fellowsheap

Rent a College Student (racs) is a marketplace where verified college students list services and clients book and pay them in the app. Payments run through Stripe Connect; students keep the full booking amount.

## Local development

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Without Supabase credentials, the app runs a fictional preview with local browser data. The Payouts preview cannot charge or withdraw money.

For real integration testing, use separate Stripe sandbox credentials and a development Supabase database. Apply all migrations in `supabase/migrations` before testing bookings. Do not point sandbox testing at production data.

## Stripe integration

See [the integration plan and setup guide](docs/stripe-integration.md) for account onboarding, webhook configuration and payout tools. Booking payments are charged when a student accepts a request and paid out when the client marks the job complete.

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
