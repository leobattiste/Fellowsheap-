import sentryConfig from "@sentry/nextjs/config";

const { withSentryConfig } = sentryConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
  async headers() {
    return [{ source: "/auth/confirm", headers: [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ] }];
  },
};

export default withSentryConfig(nextConfig, {
  org: "pheelm",
  project: "fellowsheap",
  silent: !process.env.CI,
  // Source maps upload only when SENTRY_AUTH_TOKEN is set.
  widenClientFileUpload: true,
});
