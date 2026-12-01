import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#354B3D", 600: "#2C4033", 50: "#E8EDE6" },
        sage: { DEFAULT: "#C4CEB8", 200: "#DCE3D3", 100: "#ECF0E6" },
        cream: { DEFAULT: "#F5F2E9", 200: "#EDE8DA" },
        clay: { DEFAULT: "#D9A47D", 600: "#B9805A" },
        charcoal: { DEFAULT: "#242424", 60: "rgba(36,36,36,.6)", 30: "rgba(36,36,36,.3)" },
        sep: "rgba(36,36,36,.12)",
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        serif: ["ui-serif", "New York", "Iowan Old Style", "Georgia", "serif"],
      },
      fontSize: {
        // iOS Dynamic Type (Large)
        largetitle: ["34px", { lineHeight: "41px", letterSpacing: "0.01em", fontWeight: "700" }],
        title1: ["28px", { lineHeight: "34px" }],
        title2: ["22px", { lineHeight: "28px" }],
        title3: ["20px", { lineHeight: "25px" }],
        headline: ["17px", { lineHeight: "22px", fontWeight: "600" }],
        body: ["17px", { lineHeight: "22px", letterSpacing: "-0.01em" }],
        callout: ["16px", { lineHeight: "21px" }],
        subhead: ["15px", { lineHeight: "20px" }],
        footnote: ["13px", { lineHeight: "18px" }],
        caption: ["12px", { lineHeight: "16px" }],
        caption2: ["11px", { lineHeight: "13px" }],
      },
      borderRadius: { card: "22px", sheet: "14px", group: "12px" },
      transitionTimingFunction: { ios: "cubic-bezier(.32,.72,0,1)" },
    },
  },
  plugins: [],
} satisfies Config;
