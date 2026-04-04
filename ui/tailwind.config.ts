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
        background: "var(--background)",
        foreground: "var(--foreground)",
        accent: "#8b4513",
        "accent-light": "#d4a574",
        "chat-bg": "#f5f0eb",
        border: "#e0d5c8",
      },
    },
  },
  plugins: [],
};
export default config;
