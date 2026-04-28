// === frontend/tailwind.config.ts ===

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0a",
        surface: "#111111",
        border: "#222222",
        accent: "#00ff88",
        "accent-dim": "#00ff8833",
        muted: "#555555",
        "text-base": "#e8e8e8",
        "emotion-happy": "#00ff88",
        "emotion-sad": "#3b82f6",
        "emotion-angry": "#ff3b3b",
        "emotion-relaxed": "#a855f7",
      },
      fontFamily: {
        pixel: ["VT323", "monospace"],
        mono: ["IBM Plex Mono", "monospace"],
      },
      animation: {
        "cell-ripple": "cell-ripple var(--duration, 2s) ease-out var(--delay, 0ms) backwards",
      },
      keyframes: {
        "cell-ripple": {
          "0%": { opacity: "1" },
          "100%": { transform: "scale(0.8)", opacity: "0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
