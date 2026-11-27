import type { Config } from "tailwindcss";
const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), panel: v("panel"), sunk: v("sunk"), line: v("line"), ink: v("ink"), muted: v("muted"),
        brand: v("brand"), "brand-ink": v("brand-ink"), inbound: v("inbound"), outbound: v("outbound"),
        live: v("live"), danger: v("danger"), ok: v("ok"), cold: v("cold"),
      },
      fontFamily: {
        sans: ["'Schibsted Grotesk'", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        urdu: ["'Noto Nastaliq Urdu'", "'Jameel Noori Nastaleeq'", "serif"],
      },
      borderRadius: { ctl: "5px", pan: "9px" },
      keyframes: {
        wave: { "0%,100%": { transform: "scaleY(.25)" }, "50%": { transform: "scaleY(1)" } },
        ring: { "0%": { boxShadow: "0 0 0 0 rgb(var(--live) / .55)" }, "100%": { boxShadow: "0 0 0 9px rgb(var(--live) / 0)" } },
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { wave: "wave 1.1s ease-in-out infinite", ring: "ring 1.6s ease-out infinite", rise: "rise .35s ease-out both" },
    },
  },
  plugins: [],
} satisfies Config;
