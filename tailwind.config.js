/** @type {import('tailwindcss').Config} */
// Colours are CSS variables (rgb triplets) so the light/dark toggle restyles
// every page without per-component changes. Values live in src/index.css.
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        elevated: v("elevated"),
        border: v("border"),
        muted: v("muted"),
        fg: v("fg"),
        accent: v("accent"),
        // Accent for small text: darker in light mode, lighter in dark mode,
        // so it always passes contrast. Kept under the old name for reuse.
        "accent-glow": v("accent-text"),
      },
      fontFamily: {
        display: ["Archivo Variable", "Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Archivo Variable", "Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Geist Mono Variable", "Geist Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      maxWidth: {
        container: "1240px",
      },
    },
  },
  plugins: [],
};
