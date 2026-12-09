# Fellowsheap

Fellowsheap helps college students raise money for essentials. Supporters donate to a student's campaign; verified students manage settled funds and bank payouts through Stripe Connect.

## Local development

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Without Supabase credentials, the app runs a fictional preview with local browser data. The Payouts preview cannot charge or withdraw money.

For real integration testing, use separate Stripe sandbox credentials and a development Supabase database. Apply the fundraising migrations and the new payment-ledger migration before testing Checkout. Do not point sandbox testing at production data.

## Stripe integration

See [the integration plan and setup guide](docs/stripe-integration.md) for account onboarding, donation processing, webhook configuration, payout tools, sandbox tests and the production rollout steps.

The existing direct-charge model is preserved: each donation is charged on the student's connected Stripe account. Optional tips go to Fellowsheap as application fees; the student receives the donation less processing fees. Students can view pending and available balances, use Stripe's standard-payout tools, and manage their bank details. Funds do not depend on reaching a campaign goal.

Payments fail clearly when the configured Stripe mode and credentials do not match. Production never falls back to simulated donations.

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
