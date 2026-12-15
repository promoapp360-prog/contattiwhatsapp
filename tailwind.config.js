/** @type {import('tailwindcss').Config} */
export default {
  content: ["./client/index.html", "./client/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { navy: "#0B3D91", blue: "#2E8DE6", turquoise: "#00B6C8", sky: "#E6F7FF", ink: "#0A2350" },
        wa: "#25D366",
      },
      fontFamily: { sans: ["Poppins", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
