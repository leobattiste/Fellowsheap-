# Fellowsheap Payments and Connect

## Plan and scope

The Stripe MCP implementation planner completed and accepted guide `iguide_61VttN01th5ryVebQ41GRQoSE5ZlT` on the Fellowsheap account. The business is personal crowdfunding for verified students' essential needs, with one-time gifts and bank payouts. It is not a store or a subscription service.

The planner's generic marketplace tree recommends destination charges when no platform hold is required, or separate charges and transfers when release depends on a later condition. Its tree does not have a personal-crowdfunding branch. We adapted the implementation to preserve Fellowsheap's existing direct charges and connected-account IDs. This avoids silently moving fee and loss responsibility to the platform. The accepted leaf matches the existing application-fee mechanism; it does not classify Fellowsheap as a SaaS business.

This change adds the missing student money-management experience and improves donation recording. A future switch to destination charges requires a separate decision about fee deductions, donor statements, refunds and platform loss liability. No campaign-goal lock or hold-and-release rule is introduced.

## Money flow

1. A donor chooses a donation amount and an optional tip. The server validates integer cents, active campaign, account ownership, capability and environment.
2. A server-owned checkout intent is saved before creating a Stripe-hosted Checkout Session. An unchanged retry reuses its UUID and Stripe idempotency key.
3. Stripe charges the student's connected account. The optional tip is Fellowsheap's application fee. Existing economics are preserved: the student receives the donation less Stripe processing fees. No tax-deductibility claim is made.
4. Signature-verified connected-account webhooks record successful payments, even if the donor never returns. The return page can reconcile a session but shows pending until payment is confirmed.
5. A student's Stripe balance distinguishes available funds from settlement-pending funds. Stripe's embedded standard-payout component lets them manage withdrawals, payout schedules and bank details, with Stripe authentication enabled. The app does not implement its own money-transfer endpoint.
6. Payouts can be automatic on the account's existing schedule. The app does not silently change existing payout schedules. A bank payout in transit is not displayed as received.

Payout balances come from Stripe, not campaign fundraising totals. Refunds, disputes, processing fees, prior payouts and settlement timing can make the values differ.

## Accounts and onboarding

New accounts use Accounts v2 merchant configuration for the retained direct-charge model, US identity, USD, Express dashboard, and Stripe-owned pricing and negative-balance responsibility where the current GA API supports it. The Stripe client pins API `2026-11-18.endive` with SDK 23.2.0. Existing account IDs and immutable responsibility settings are preserved.

Hosted onboarding handles identity and bank details. Embedded components provide notification banners, account management and standard payouts; a freshly generated Stripe dashboard link is also available. Card capability and bank payout readiness are separate checks. Newly created legacy accounts awaiting Accounts v2 availability remain unready for charges until their capability can be checked.

Resources:

- [Accounts v2 migration](https://docs.stripe.com/connect/accounts-v2/migrate-integration)
- [Express with Stripe-owned pricing and risk](https://docs.stripe.com/changelog/endive/2026-11-18/express-accounts-v2-stripe-owned-pricing-negative-balance-liability)
- [Embedded payouts](https://docs.stripe.com/connect/supported-embedded-components/payouts)
- [Payout timing and statuses](https://docs.stripe.com/connect/manage-connected-account-payouts)
- [Destination charges alternative](https://docs.stripe.com/connect/destination-charges)

## Configuration

Use a separate Stripe sandbox and matching development database for testing. The connected MCP session currently exposes only the live Fellowsheap account; no real charge or withdrawal was used for validation.

| Variable | Purpose |
| --- | --- |
| `STRIPE_MODE` | Required: `sandbox` or `live`. Must match server and publishable key modes. |
| `STRIPE_DONATIONS_ENABLED` | Live checkout requires explicit `true` after launch validation; absent or `false` keeps donations closed. |
| `STRIPE_SECRET_KEY` | Server-only restricted API key preferred. Never add `NEXT_PUBLIC_`. |
| `STRIPE_PUBLISHABLE_KEY` | Public Stripe key returned only to the secure embedded-component initializer. `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is also supported. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the matching environment's connected-account webhook. |
| `SERVER_SECRET` | Server-only guard that must match the database's existing `private.check_secret` configuration. |
| `NEXT_PUBLIC_SITE_URL` | Trusted HTTPS app origin for Stripe return URLs; localhost HTTP is supported for development. |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase project credentials. |
| `STRIPE_INTEGRATION_IDENTIFIER` | Optional stable Checkout reporting label. Default labels are stable across retries of the same random checkout UUID. |

Store server keys and webhook secrets as sensitive Vercel environment variables, with distinct production and preview values. Do not copy production secrets into preview deployments or source files. Server key values were never printed or added to source; subsequent production diagnostics checked only their key categories. Missing or inconsistent configuration returns an unavailable error instead of recording simulated donations.

A restricted server key needs the permissions used by this app: Accounts v2 read/create, Account Links create, Account Sessions create, Checkout Sessions read/create, Payment Intents read, Charges read, Disputes read, Balance read, Payouts read and Balance Settings read. Verify these permissions in the sandbox and expand only for a documented 403 failure. Connected-account access must be allowed. The backend does not require arbitrary payout-write permissions because Stripe's authenticated embedded UI performs standard-payout actions.

## Database deployment

Apply `supabase/migrations/20261208205843_stripe_payments_and_payouts.sql` to an environment with the current Fellowsheap fundraising schema before running the new checkout code. Review the existing migration history first: the deployed project's migration names/versions differ from this repository's older baseline. Do not reset or replay the entire migration directory against production to resolve that discrepancy.

The new migration provides mode-scoped account mapping, immutable checkout records, replay-safe settlement, refund/dispute state and a private ledger that survives public campaign/profile deletion. Public fundraising projections exclude sandbox records and apply net refund/dispute adjustments. Refund reporting conservatively allocates cumulative refunded charge amounts against donation principal first, then the tip. This is reporting logic; Stripe handles the actual refund and application-fee operations.

Anonymous donors' IDs are not exposed through recipient table reads. Public RPCs return masked data. Privileged mutation entry points require the server-only database guard; private tables are inaccessible to public client roles. The old client-callable simulated-donation function is disabled by the migration.

## Webhooks

Create a **connected accounts** event destination for `/api/stripe/webhook` in the matching environment. At review time, the live account had no webhook endpoints. Set its signing secret as `STRIPE_WEBHOOK_SECRET` before deploying that environment.

Required payment/account events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `charge.refunded`
- `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`
- `charge.dispute.funds_withdrawn`, `charge.dispute.funds_reinstated`
- `account.updated`

The handler validates the signature and mode, binds events to immutable account-owned checkout records, and returns a failure when persistence needs a retry. Duplicate settlement remains idempotent. Refund/dispute handlers fetch current Stripe state so stale delivery does not overwrite a newer state. Checkout metadata contains only an opaque checkout reference, not donor names or messages.

Accounts v2 merchant changes also emit v1 `account.updated` snapshot events, so the existing snapshot destination covers readiness for both account API versions. A future thin-event destination must use `parseEventNotification()` and its own signing secret; never reuse the snapshot verifier or signing secret.

Payout history is read from Stripe on demand and after refresh; Stripe's embedded tools handle payout operations. Future local payout notifications should consume `payout.created`, `payout.updated`, `payout.paid` and `payout.failed`, rather than inferring bank arrival from payment success.

For local sandbox delivery, authenticate the CLI to the Fellowsheap sandbox and use the CLI's current `stripe listen --help` options to forward connected-account events to the local webhook. Use that listener's signing secret locally, not a production endpoint secret.

## Validation and rollout

Run `npm test`, `npx tsc --noEmit`, `npm run build`, and `npm run check:secrets`. Automated tests use fake Stripe clients and an in-memory PostgreSQL engine; no live money moves.

Before enabling real donations, complete sandbox end-to-end checks with the actual account and keys: onboarding and remediation; successful, declined and delayed payments; duplicate/reordered webhook delivery and database retry; partial/full refunds and disputes; disabled bank payouts; bank management; available versus pending funds; and payout history. Validate that donations remain correct if the browser never returns from Checkout.

Deploy the schema, configure the matching sensitive variables and webhook, then deploy the code in a nonproduction environment. Verify the account's crowdfunding eligibility and onboarding requirements with Stripe before enabling the live flow. Production rollout must use the intended live keys and live webhook secret together; a stored production key alone does not make the integration complete.

No live account responsibility, payout schedule, bank destination or money movement was changed. Schema and webhook setup are recorded below.

## Launch setup update

- The payment ledger migration was applied to Supabase and private ledger reads were checked as denied to anonymous and authenticated clients.
- Live connected-account webhook `we_1UkqKbGRQoSE5ZlTGctLYdlj` was created at the canonical `/api/stripe/webhook` endpoint; its signing secret is stored as a sensitive production variable.
- Production mode and canonical site origin are configured. `STRIPE_DONATIONS_ENABLED=false` keeps live donations closed independently of onboarding/webhook configuration. A missing flag also fails closed.
- The live platform account reports charges/payouts enabled and no currently overdue verification requirements. This is not proof of Stripe approval for the personal-crowdfunding use case.
- Created a separate temporary sandbox `acct_1UknVGLWnf9qgovP`. Real test-mode successful payment, declined card, partial refund and remaining refund passed. Balance and Accounts v2 requests return permission errors until the sandbox is claimed. Thus no full application-to-Connect-to-bank-payout end-to-end pass is claimed. The sandbox expires December 16, 2026 unless claimed.
- The existing Vercel test key was subsequently verified against sandbox account `acct_1UkUYRK0SJk3PgkN`. It supports Accounts v2 creation, hosted onboarding links, embedded payout sessions, balances/history and direct Checkout creation. Test account `acct_1UkqXXK0SJEM7LLx` remains restricted until Stripe-hosted identity, terms and bank collection are completed. API attempts to accept terms or attach bank details were denied under Stripe-owned requirement collection; the application correctly uses Stripe-hosted tools instead.
- Full application Checkout, authenticated bank management and successful/failed bank payout testing still require completed sandbox onboarding and matching sandbox publishable credentials. The temporary CLI sandbox need not be claimed to use the separately verified existing sandbox key. Never use live payments or withdrawals as fake test data.
- Production diagnostics found `sk_test_` server keys in both `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`. Their values were not printed. Production's explicit live mode rejects them and the webhook returns 503 until corrected. The owner must replace them with a matching live server key and `pk_live_` publishable key in Vercel, then redeploy. Do not change production to sandbox mode or reuse a live webhook secret for sandbox delivery.
- Initial rollout is US individuals aged 18+ with USD bank payouts. Existing signup terms attest adulthood; Stripe onboarding handles identity checks. No independent age-verification service was added.
- Run all application/auth/database tests with `npm test`; run the production build and secret scan before rollout. Keep live donations closed until connected-account onboarding, balances, payout restrictions, refunds/disputes and delivery retries have been exercised with the verified sandbox, and crowdfunding eligibility is confirmed.

### Repeatable external API checks

`node scripts/stripe-sandbox-smoke.mjs` checks test-key/account access without printing key material. Explicit `STRIPE_SMOKE_CONNECT=true` creates only a tagged synthetic account, onboarding/session resources and an expired Checkout session. Add `STRIPE_SMOKE_PAYMENTS=true` to check charge readiness and rejection before verification, or exercise direct card/decline/refund operations after that synthetic account completes hosted sandbox onboarding. The script refuses live keys, exits nonzero for unexpected failures, and reports blocked hosted steps separately. It does not send real emails or write application database records. Bank payout completion, browser authentication and webhook delivery are separate acceptance checks.
