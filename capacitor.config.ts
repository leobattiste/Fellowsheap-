import type { CapacitorConfig } from "@capacitor/cli";

// The iOS app is a native shell around the live site, so every web deploy
// reaches the app instantly. Native features (push, haptics, share, calls)
// are added as Capacitor plugins on top.
const config: CapacitorConfig = {
  appId: "com.fellowsheap.app",
  appName: "Fellowsheap",
  webDir: "public", // unused while server.url is set, but Capacitor requires a folder
  server: {
    url: "https://fellowsheap.vercel.app",
    cleartext: false,
  },
  ios: {
    contentInset: "never", // the page handles safe areas itself (viewport-fit=cover)
    backgroundColor: "#FFFFFF",
    limitsNavigationsToAppBoundDomains: false,
  },
};

export default config;
