import sentryConfig from "@sentry/nextjs/config";

const { withSentryConfig } = sentryConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
  // Fundraising pages were removed in the Rent a College Student pivot.
  async redirects() {
    return [
      { source: "/fundraise/:path*", destination: "/profile/services", permanent: false },
      { source: "/fundraise", destination: "/profile/services", permanent: false },
      { source: "/donations", destination: "/bookings", permanent: false },
      { source: "/saved", destination: "/explore", permanent: false },
      { source: "/discover", destination: "/explore", permanent: false },
      { source: "/campaign/:id*", destination: "/explore", permanent: false },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "pheelm",
  project: "fellowsheap",
  silent: !process.env.CI,
  // Source maps upload only when SENTRY_AUTH_TOKEN is set.
  widenClientFileUpload: true,
});
