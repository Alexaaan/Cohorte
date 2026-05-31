/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/frontend/**/*.{ts,tsx,html}", "./src/shared/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        tower: {
          ink: "#09090b",
          sky: "#f4f4f5",
          cyan: "#5b7fff",
          lime: "#3fa36a",
          coral: "#8e1f35",
          gold: "#a67c52",
          steel: "#232933"
        }
      },
      fontFamily: {
        display: ["Inter", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      boxShadow: {
        glow: "inset 0 1px 0 rgba(255,255,255,0.04), 0 12px 32px rgba(0,0,0,0.22)",
        command: "0 0 0 1px rgba(255,255,255,0.06), 0 18px 50px rgba(0,0,0,0.28)"
      }
    }
  },
  plugins: []
};
