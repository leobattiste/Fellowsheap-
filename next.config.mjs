import sentryConfig from "@sentry/nextjs/config";

const { withSentryConfig } = sentryConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
  // Fundraising pages were removed in the Rent a College Student pivot.
  // /@username is served by the profile page in app/u/[username]
  async rewrites() {
    return [{ source: "/@:username", destination: "/u/:username" }];
  },
  async redirects() {
    return [
      { source: "/fundraise/:path*", destination: "/profile/services", permanent: false },
      { source: "/fundraise", destination: "/profile/services", permanent: false },
      { source: "/donations", destination: "/bookings", permanent: false },
      { source: "/saved", destination: "/students", permanent: false },
      { source: "/discover", destination: "/students", permanent: false },
      { source: "/explore", destination: "/students", permanent: true },
      { source: "/campaign/:id*", destination: "/students", permanent: false },
      // Profiles live at /@username
      { source: "/u/:username", destination: "/@:username", permanent: true },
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
