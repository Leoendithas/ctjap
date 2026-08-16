/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
      colors: {
        sumi: "#202124",
        washi: "#fffaf1",
        persimmon: "#f97316",
        matcha: "#60845b",
        indigoInk: "#324376",
      },
      boxShadow: {
        soft: "0 18px 50px rgba(32, 33, 36, 0.12)",
      },
    },
  },
  plugins: [],
};
