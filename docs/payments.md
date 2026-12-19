# Payments

fittte uses Stripe for booking payments (Connect, direct charges), the one-time $39 partner fee and the partner ID check.

## Connect setup (locked)

| Setting | Value |
| --- | --- |
| API | Accounts v2 (`POST /v2/core/accounts`) |
| Dashboard | `none`: partners use Connect embedded components inside fittte |
| Configurations | `merchant` (card payments) and `customer` |
| Fees | `fees_collector: stripe`: Stripe takes its processing fee from the partner's balance |
| Losses | `losses_collector: stripe`: Stripe covers eligible negative balances |
| Charge type | Direct charges on the partner's account (`Stripe-Account` header) |
| Onboarding | Embedded (`account_onboarding` component) |

`application_fee_amount` is only fittte's cut (`PLATFORM_FEE_CENTS` in `lib/booking-payments.ts`, currently 0, so it isn't sent).

## Partner setup

1. Stripe Identity checks the partner's ID (`lib/partner-application.ts`, on fittte's platform account).
2. The partner pays the one-time $39 fee with embedded Checkout inside the app (platform account).
3. In Dashboard › Payouts, fittte creates their connected account (`POST /api/stripe/connect`) with the settings above and saves the account ID against their user on the server. The browser never sends an account ID.
4. `POST /api/stripe/account-session` returns only an Account Session client secret. The page mounts embedded onboarding until the account is ready, then Payments, Payouts, Account management and the notification banner.

A partner can take payments only when `configuration.merchant.capabilities.card_payments.status` is `active` (Accounts v2). The app never relies on `charges_enabled` or on reaching a return URL.

## Booking payments

1. A client requests a session. Nothing is charged.
2. When the partner accepts, the client pays in the app with embedded Stripe Checkout (`ui_mode: embedded_page`), created on the partner's connected account. The amount comes from the booking record on the server, in cents, with an idempotency key.
3. The money lands in the partner's Stripe balance. The partner is the merchant of record.
4. "Mark complete" moves no money; it closes the booking and opens reviews.
5. Refunds (`/api/bookings/refund`) run on the partner's account and come out of their balance. Disputes do too.
6. Weekly series: the first Checkout saves the card on the partner's account. `/api/cron/series` (Vercel Cron, `CRON_SECRET`) charges it off-session about a day before each session, only if the partner's account is still ready.

## Webhook

`/api/stripe/webhook` verifies every signature and rejects anything it can't verify. Each event ID is recorded after it's handled, so repeats are skipped.

Each deployment registers its own destinations with `GET /api/stripe/webhook-setup`, which stores the signing secrets server-side (`private.stripe_webhook_secrets`) and never returns them. In production it only answers on the protected `*.vercel.app` deployment URL and points Stripe at `NEXT_PUBLIC_SITE_URL`; on previews (sandbox keys) it uses Vercel's automation bypass secret. Secrets in environment variables still work too.

| Destination | Secret | Events |
| --- | --- | --- |
| Platform (snapshot) | `STRIPE_WEBHOOK_SECRET` | `identity.verification_session.*`, `checkout.session.completed` / `async_payment_succeeded` (partner fee) |
| Connected accounts (snapshot) | `STRIPE_CONNECT_WEBHOOK_SECRET` | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `charge.dispute.created`, `payout.failed`, `account.updated` |
| Connected accounts (thin, v2) | `STRIPE_THIN_WEBHOOK_SECRET` | `v2.core.account.updated`, `v2.core.account[requirements].updated`, `v2.core.account[configuration.merchant].capability_status_updated`, `v2.core.account[configuration.customer].capability_status_updated` |

Create each destination on API version `2026-11-18.endive` (pinned in `lib/server.ts`).

Local testing (sandbox keys only; the CLI prints one signing secret, set it as `STRIPE_WEBHOOK_SECRET`):

```sh
stripe listen --forward-to localhost:3000/api/stripe/webhook \
  --forward-connect-to localhost:3000/api/stripe/webhook \
  --forward-thin-to localhost:3000/api/stripe/webhook --thin-events '*'
```

## Configuration

| Variable | Purpose |
| --- | --- |
| `STRIPE_MODE` | `sandbox` or `live`. Must match the key modes. |
| `STRIPE_SECRET_KEY` | Server-only Stripe key. |
| `STRIPE_PUBLISHABLE_KEY` | Public key for Connect embedded components. |
| `STRIPE_WEBHOOK_SECRET` / `STRIPE_CONNECT_WEBHOOK_SECRET` / `STRIPE_THIN_WEBHOOK_SECRET` | Signing secrets, one per event destination. |
| `SERVER_SECRET` | Guard for privileged database functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase secret key used by API routes. |
| `CRON_SECRET` | Authenticates the weekly-series cron. |
| `NEXT_PUBLIC_SITE_URL` | HTTPS origin for Stripe return URLs. |

## Sandbox acceptance test

1. Onboard a test partner with Stripe's test values: date of birth `1901-01-01`, address line `address_full_match`, SSN last 4 `0000`, routing `110000000`, account `000123456789`. Check that `card_payments` becomes `active`.
2. Book and pay with `4242 4242 4242 4242`. The payment appears in the partner's Payments tab.
3. Cancel and refund it; the booking shows Refunded.
4. Pay another booking with `4000 0000 0000 0259`; the dispute marks the booking Disputed.

`node scripts/stripe-sandbox-smoke.mjs` checks sandbox key access and refuses live keys.
