# Payments

fittte uses Stripe for three things: booking payments, the partner application fee and the partner ID check.

## Booking payments

Bookings use separate charges and transfers (`lib/booking-payments.ts`):

1. A client requests a session. Nothing is charged yet.
2. When the partner accepts, the client pays through Stripe Checkout. The money is held on the platform.
3. When the client marks the session complete, the full amount is transferred to the partner's connected account. There is no booking fee.
4. Weekly bookings save the client's card for that series. `/api/cron/series` (Vercel Cron, guarded by `CRON_SECRET`) charges it about a day before each session.
5. Refunds and cancellations go through `/api/bookings/refund`.

## Partner application

Anyone can become a partner (`lib/partner-application.ts`):

- Stripe Identity checks their ID.
- They pay a one-time $49 fee through Stripe Checkout.
- Once both are done the database marks them as an approved partner, and they can set up payouts through Stripe Connect (hosted onboarding, then embedded payout components in Dashboard).

## Webhook

`/api/stripe/webhook` verifies the signature and handles:

- `checkout.session.completed`, `checkout.session.async_payment_succeeded` (booking payments and the partner fee)
- `charge.dispute.created`
- `identity.verification_session.*`
- `account.updated`

## Configuration

| Variable | Purpose |
| --- | --- |
| `STRIPE_MODE` | `sandbox` or `live`. Must match the key modes. |
| `STRIPE_SECRET_KEY` | Server-only Stripe key. |
| `STRIPE_PUBLISHABLE_KEY` | Public key for embedded components. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the webhook. |
| `SERVER_SECRET` | Guard for privileged database functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase secret key used by API routes. |
| `CRON_SECRET` | Authenticates the weekly-series cron. |
| `NEXT_PUBLIC_SITE_URL` | HTTPS origin for Stripe return URLs. |

Use a Stripe sandbox and a separate development database for testing. `node scripts/stripe-sandbox-smoke.mjs` checks sandbox key access and refuses live keys.
