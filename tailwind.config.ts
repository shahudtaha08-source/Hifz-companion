import type { Config } from "tailwindcss";

// Design intent: peaceful, minimal, Islamic-but-restrained, high legibility for
// Arabic text. Colors are deliberately muted (no bright/gamified palette).
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: {
          light: "#FBF8F2",
          dark: "#0F1512",
        },
        ink: {
          light: "#1C2521",
          dark: "#E7E4DA",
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
      maxWidth: {
        reader: "48rem",
      },
    },
  },
  plugins: [],
};

export default config;
