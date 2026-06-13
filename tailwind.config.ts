import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefdf3",
          100: "#d6f9e2",
          200: "#aff2c8",
          300: "#79e6a6",
          400: "#3fd07f",
          500: "#18b563",
          600: "#0c934f",
          700: "#0a7442",
          800: "#0c5c37",
          900: "#0b4b2f",
          950: "#022a18",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
