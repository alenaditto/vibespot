import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "Noto Sans", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        glass: "0 12px 40px rgba(48, 24, 40, 0.1), inset 0 1px 0 rgba(255,255,255,0.85)",
      },
    },
  },
  plugins: [],
};

export default config;
