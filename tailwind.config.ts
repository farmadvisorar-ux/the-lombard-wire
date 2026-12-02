import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: {
          DEFAULT: "#F7F3EB",
          light: "#FCF9F4",
          warm: "#EFE9DC",
          rule: "#D8D0C1",
        },
        ink: {
          DEFAULT: "#141210",
          body: "#3A3530",
          muted: "#6E665C",
          faint: "#9A9186",
        },
        claret: {
          DEFAULT: "#8B1E2F",
          dark: "#6E1523",
          tint: "#F5E8EA",
        },
        ledger: {
          up: "#165B33",
          upBg: "#E6F0EA",
          down: "#991B1B",
          downBg: "#F7E8E8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
