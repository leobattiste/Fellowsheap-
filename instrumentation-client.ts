import * as Sentry from "@sentry/nextjs";

// Email links contain a one-time credential. Do not record this page or its URL.
const emailConfirmation = window.location.pathname === "/auth/confirm";
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: process.env.NODE_ENV === "production" && !emailConfirmation,
  tracesSampleRate: 0.2,
  // Replays only when an error happens; text and media are masked so donor and student details stay private.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  integrations: emailConfirmation ? [] : [Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true })],
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
