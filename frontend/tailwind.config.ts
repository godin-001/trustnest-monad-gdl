import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        nest: {
          bg: "#0b0b10",
          card: "#15151c",
          border: "#262633",
          accent: "#7c5cff",
          accent2: "#22d1b3",
          warn: "#f5a524",
          danger: "#ef4444",
          ok: "#22c55e",
        },
      },
    },
  },
  plugins: [],
};

export default config;
