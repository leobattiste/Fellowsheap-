import { db, origin, SECRET, stripe, userFrom, paymentMode, stripeIntegrationIdentifier, billingConfiguration } from "@/lib/server";
import { ConnectError, getChargeReadiness } from "@/lib/stripe-connect";
import { PaymentError } from "@/lib/payment-validation";
import { createDonationCheckout } from "@/lib/payment-checkout";

export const POST = createDonationCheckout({
  configured: () => billingConfiguration().configured && Boolean(process.env.STRIPE_WEBHOOK_SECRET),
  mode: paymentMode, secret: () => SECRET, user: userFrom, database: db, client: stripe, origin,
  integrationIdentifier: stripeIntegrationIdentifier,
  ready: async (accountId) => {
    try { return await getChargeReadiness(accountId); }
    catch (error) { if (error instanceof ConnectError) throw new PaymentError(error.message, error.status); throw error; }
  },
});
