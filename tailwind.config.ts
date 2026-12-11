import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#161616", 600: "#000000", 50: "#EDEDED" },
        sage: { DEFAULT: "#D9D9D9", 200: "#E8E8E8", 100: "#F1F1F1" },
        cream: { DEFAULT: "#FFFFFF", 200: "#F0F0F0" },
        clay: { DEFAULT: "#A8A8A8", 600: "#6B6B6B" },
        charcoal: { DEFAULT: "#1A1A1A", 60: "rgba(26,26,26,.74)", 30: "rgba(26,26,26,.3)" },
        sep: "rgba(0,0,0,.12)",
        line: "#DCDCDC",
        // Accent: money and progress only (amounts raised, progress, goal reached).
        money: { DEFAULT: "#1F8A4C", 50: "#E8F5EC" },
        // Status outlines
        status: { live: "#1F8A4C", review: "#B26B00", changes: "#D92D20", closed: "#8A8A8A" },
        // Unread markers
        alert: "#E5484D",
      },
      fontFamily: {
        sans: ["Switzer", "-apple-system", "BlinkMacSystemFont", "SF Pro Text", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        serif: ["Switzer", "-apple-system", "BlinkMacSystemFont", "SF Pro Display", "system-ui", "sans-serif"],
      },
      // Keep existing weight utilities compatible while capping emphasis at semibold.
      fontWeight: { bold: "600", extrabold: "600", black: "600" },
      fontSize: {
        // iOS Dynamic Type (Large)
        largetitle: ["35px", { lineHeight: "42px", letterSpacing: "0.01em", fontWeight: "600" }],
        title1: ["28px", { lineHeight: "34px" }],
        title2: ["22px", { lineHeight: "28px" }],
        title3: ["18px", { lineHeight: "24px", fontWeight: "600" }],
        headline: ["18px", { lineHeight: "24px", fontWeight: "600" }],
        body: ["16px", { lineHeight: "24px", letterSpacing: "-0.01em" }],
        callout: ["16px", { lineHeight: "24px" }],
        subhead: ["16px", { lineHeight: "24px" }],
        footnote: ["16px", { lineHeight: "24px" }],
        caption: ["16px", { lineHeight: "24px" }],
        caption2: ["16px", { lineHeight: "24px" }],
      },
      borderRadius: { card: "20px", sheet: "20px", group: "20px" },
      transitionTimingFunction: { ios: "cubic-bezier(.32,.72,0,1)" },
    },
  },
  plugins: [],
} satisfies Config;
