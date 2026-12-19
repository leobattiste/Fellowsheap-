"use client";

import { useMemo } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { Sheet } from "./ui";

export interface CheckoutSession { clientSecret: string; publishableKey: string; stripeAccount?: string | null }

/**
 * Stripe Checkout inside a fittte sheet: the card form, 3-D Secure and the result all stay in the app.
 * For bookings, Stripe.js is initialized on the partner's connected account (direct charge).
 */
export function InAppCheckout({ session, title, onClose, onComplete }: { session: CheckoutSession | null; title: string; onClose: () => void; onComplete: () => void }) {
  const stripe = useMemo(() => session ? loadStripe(session.publishableKey, session.stripeAccount ? { stripeAccount: session.stripeAccount } : undefined) : null,
    [session?.publishableKey, session?.stripeAccount]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet open={Boolean(session)} onClose={onClose} title={title} detent="large">
      {session && stripe && (
        <div className="px-1 pb-6">
          <EmbeddedCheckoutProvider key={session.clientSecret} stripe={stripe} options={{ fetchClientSecret: async () => session.clientSecret, onComplete }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      )}
    </Sheet>
  );
}

/** Stripe Identity's own modal, opened over fittte. Resolves with an error message, or null when submitted. */
export async function verifyIdentityInApp(publishableKey: string, clientSecret: string): Promise<string | null> {
  const stripe = await loadStripe(publishableKey);
  if (!stripe) return "Couldn't load the ID check. Try again.";
  const { error } = await stripe.verifyIdentity(clientSecret);
  if (!error) return null;
  return error.code === "session_cancelled" ? "ID check closed. You can continue it anytime." : (error.message ?? "The ID check didn't finish. Try again.");
}
