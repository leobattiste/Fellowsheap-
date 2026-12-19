# fittte

fittte (repo: Fellowsheap) is a marketplace for booking fitness partners. Anyone can become a partner by passing an ID check and paying a one-time $39 fee; clients find partners by activity and area, book in-person sessions and pay in the app. Payments run through Stripe Connect as direct charges: clients pay partners directly, and fittte takes no booking fee.

## Local development

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Without Supabase credentials, the app runs a fictional preview with local browser data. The Payouts preview cannot charge or withdraw money.

For real integration testing, use separate Stripe sandbox credentials and a development Supabase database. Apply all migrations in `supabase/migrations` before testing bookings. Do not point sandbox testing at production data.

## Stripe integration

See [docs/payments.md](docs/payments.md) for the booking money flow, the partner application, webhooks and configuration. Clients pay once a partner accepts; the money goes straight to the partner's Stripe account.

Earlier versions (fundraising, college-student services) were removed in December 2026; their database tables are kept read-only in the `archive` schema. Some database names still say `student` (for example `bookings.student_id`, `is_student`); in the app these mean the partner.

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
