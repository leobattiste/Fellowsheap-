import { billingConfiguration, paymentMode, stripe } from "@/lib/server";
import { syncKnownPayoutAccount } from "@/lib/stripe-connect";
import { createPaymentWebhook, dispatchPaymentEvent } from "@/lib/payment-webhook";
import { handleBookingEvent } from "@/lib/booking-payments";
import { handlePartnerEvent } from "@/lib/partner-application";

/** Connect snapshot endpoint. Required events and CLI forwarding are documented in README. */
export const POST = createPaymentWebhook({
  configured: () => billingConfiguration().configured && Boolean(process.env.STRIPE_WEBHOOK_SECRET),
  verify: (body, signature) => stripe().webhooks.constructEventAsync(body, signature, process.env.STRIPE_WEBHOOK_SECRET!),
  handle: async (event) => (await handlePartnerEvent(event)) || (await handleBookingEvent(event)) ? undefined : dispatchPaymentEvent(event, paymentMode().livemode, {
    account: syncKnownPayoutAccount,
  }),
});
