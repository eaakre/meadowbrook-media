import type { Config } from "tailwindcss";

/**
 * Shared Tailwind theme. Maps semantic classes (bg-primary, border-border,
 * rounded-md, ...) to the CSS variables each client defines in its own
 * globals.css — so restyling a client never touches shared code, and theme
 * additions here reach every client at once.
 */
export const tailwindPreset: Partial<Config> = {
  theme: {
    extend: {
      colors: {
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
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        border: "hsl(var(--border))",
        destructive: "hsl(var(--destructive))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
};

/**
 * Content globs covering shared packages, relative to a client folder.
 * Spread into each client's own `content` array.
 */
export const sharedContentGlobs = [
  "../../packages/ui-core/src/**/*.{ts,tsx}",
  "../../packages/site-core/src/**/*.{ts,tsx}",
  "../../packages/modules/src/**/*.{ts,tsx}",
];

/**
 * Every CSS variable the preset references. Each client's globals.css must
 * define all of them in :root — the client contract test enforces this, so
 * adding a token here flags every client that hasn't set a value for it.
 */
export const requiredThemeTokens: string[] = Array.from(
  new Set(
    Array.from(JSON.stringify(tailwindPreset).matchAll(/var\((--[\w-]+)\)/g), (m) => m[1])
  )
);
