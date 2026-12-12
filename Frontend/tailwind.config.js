/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.25rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      screens: {
        cut: "872px",
      },
      fontFamily: {
        sans: ["Figtree Variable", "Figtree", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      colors: {
        // Named palette. Everything in the app is built from these.
        ink: "#15201C",
        soft: "#5B6660",
        faint: "#869089",
        line: "#DFE4E1",
        surface: "#F4F6F5",
        brand: {
          DEFAULT: "#0F6B4F",
          hover: "#0B5640",
          tint: "#E6F1EC",
        },
        // Auto-rickshaw yellow: prices and seats left only, always with ink text.
        sun: {
          DEFAULT: "#FFC83D",
          tint: "#FFF4D4",
        },
        danger: {
          DEFAULT: "#C4321F",
          hover: "#A32818",
          tint: "#FBECE9",
        },
        // Amber for anything still waiting on someone.
        warn: {
          DEFAULT: "#8A5300",
          tint: "#FCF0D9",
          line: "#E8CC92",
        },

        // Tokens the shared ui/ components expect.
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        // 6px on controls, 10px on the few real cards.
        sm: "4px",
        md: "6px",
        lg: "10px",
      },
      boxShadow: {
        // Only for things that float above the page: menus, dialogs, toasts.
        float: "0 8px 28px rgba(21, 32, 28, 0.14), 0 1px 3px rgba(21, 32, 28, 0.08)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
