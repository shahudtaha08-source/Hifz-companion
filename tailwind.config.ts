import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: {
          light: "rgb(var(--paper-light) / <alpha-value>)",
          dark: "rgb(var(--paper-dark) / <alpha-value>)",
        },
        ink: {
          light: "#372B28",
          dark: "rgb(var(--ink-dark) / <alpha-value>)",
        },
        brand: {
          50: "rgb(var(--brand-50) / <alpha-value>)",
          100: "rgb(var(--brand-100) / <alpha-value>)",
          200: "rgb(var(--brand-200) / <alpha-value>)",
          300: "rgb(var(--brand-300) / <alpha-value>)",
          400: "rgb(var(--brand-400) / <alpha-value>)",
          500: "rgb(var(--brand-500) / <alpha-value>)",
          600: "rgb(var(--brand-600) / <alpha-value>)",
          700: "rgb(var(--brand-700) / <alpha-value>)",
          800: "rgb(var(--brand-800) / <alpha-value>)",
          900: "rgb(var(--brand-900) / <alpha-value>)",
          950: "rgb(var(--brand-950) / <alpha-value>)",
        },
        champagne: "#E9DCC7",
        blush: "#DDBBB5",
        peach: "#E7B69D",
        rosewood: "#986B62",
        lavender: "#927CCB",
        cyan: "#279BB0",
        gold: {
          400: "#c9a24b",
          500: "#b48c34",
          600: "#93712a",
        },
      },
      fontFamily: {
        arabic: ["var(--font-arabic)", "Traditional Arabic", "serif"],
        ui: ["var(--font-ui)", "system-ui", "sans-serif"],
      },
      maxWidth: { reader: "48rem" },
      boxShadow: {
        "tilawa": "0 12px 36px rgb(75 52 48 / 0.08)",
        "tilawa-float": "0 18px 48px rgb(75 52 48 / 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
