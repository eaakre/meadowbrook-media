// Built-in starter themes + helpers. Plain JS (with themes.d.mts types) so the
// same file is used by the Next.js app, the tests, and the Node CLI scripts.
//
// Token values are HSL channels without the hsl(...) wrapper ("222 62% 24%")
// so Tailwind opacity modifiers work (bg-primary/90).

/** @type {import("./themes.d.mts").Theme[]} */
export const themes = [
  {
    id: "default",
    label: "Navy & Maroon",
    description: "White background, navy primary, gray neutrals, maroon accents",
    tokens: {
      background: "0 0% 100%",
      foreground: "222 47% 11%",
      primary: "222 62% 24%",
      "primary-foreground": "0 0% 100%",
      secondary: "220 14% 95%",
      "secondary-foreground": "222 47% 16%",
      muted: "220 14% 97%",
      "muted-foreground": "220 9% 38%",
      accent: "348 62% 30%",
      "accent-foreground": "0 0% 100%",
      border: "220 13% 88%",
      destructive: "0 72% 45%",
      radius: "0.375rem",
    },
  },
  {
    id: "red",
    label: "Red",
    description: "White background, bold red primary, warm grays, charcoal accents",
    tokens: {
      background: "0 0% 100%",
      foreground: "0 0% 10%",
      primary: "0 74% 42%",
      "primary-foreground": "0 0% 100%",
      secondary: "0 30% 96%",
      "secondary-foreground": "0 50% 20%",
      muted: "0 20% 97%",
      "muted-foreground": "0 4% 38%",
      accent: "0 0% 18%",
      "accent-foreground": "0 0% 100%",
      border: "0 10% 89%",
      destructive: "0 84% 35%",
      radius: "0.375rem",
    },
  },
  {
    id: "black",
    label: "Black",
    description: "Dark mode: black background, white primary, charcoal grays",
    tokens: {
      background: "0 0% 4%",
      foreground: "0 0% 96%",
      primary: "0 0% 98%",
      "primary-foreground": "0 0% 6%",
      secondary: "0 0% 15%",
      "secondary-foreground": "0 0% 96%",
      muted: "0 0% 9%",
      "muted-foreground": "0 0% 66%",
      accent: "0 0% 82%",
      "accent-foreground": "0 0% 6%",
      border: "0 0% 20%",
      destructive: "0 72% 60%",
      radius: "0.375rem",
    },
  },
  {
    id: "gray",
    label: "Gray",
    description: "Soft gray background, slate primary, cool grays, dark slate accents",
    tokens: {
      background: "210 20% 98%",
      foreground: "215 25% 15%",
      primary: "215 19% 35%",
      "primary-foreground": "0 0% 100%",
      secondary: "214 15% 91%",
      "secondary-foreground": "215 25% 15%",
      muted: "210 16% 94%",
      "muted-foreground": "215 14% 36%",
      accent: "215 28% 17%",
      "accent-foreground": "0 0% 100%",
      border: "214 14% 85%",
      destructive: "0 72% 42%",
      radius: "0.375rem",
    },
  },
];

export const defaultThemeId = "default";

/** @param {string} id */
export function getTheme(id) {
  return themes.find((theme) => theme.id === id);
}

// Token groups, in output order, with a comment explaining where each is used.
const tokenGroups = [
  ["Page background and body text", ["background", "foreground"]],
  ["Primary buttons and the navbar call-to-action", ["primary", "primary-foreground"]],
  ["Secondary buttons", ["secondary", "secondary-foreground"]],
  ["Muted section backgrounds; muted-foreground is supporting text", ["muted", "muted-foreground"]],
  ["Accents: eyebrow labels, FAQ icons, accent buttons", ["accent", "accent-foreground"]],
  ["Borders and dividers", ["border"]],
  ["Errors and destructive actions", ["destructive"]],
  ["Corner radius for cards, buttons and inputs", ["radius"]],
];

export const themeTokenNames = tokenGroups.flatMap(([, names]) => names);

const START = "/* @theme:start";
const END = "/* @theme:end */";
const BLOCK = /\/\* @theme:start[\s\S]*?\/\* @theme:end \*\//;

/**
 * The :root block for a theme, wrapped in markers so the CLI can swap it later.
 * @param {import("./themes.d.mts").Theme} theme
 */
export function themeToCss(theme) {
  const body = tokenGroups
    .map(
      ([comment, names]) =>
        `  /* ${comment} */\n` + names.map((n) => `  --${n}: ${theme.tokens[n]};`).join("\n")
    )
    .join("\n\n");

  return `${START} "${theme.id}" — ${theme.label}.
   Starting point from the theme picker; edit any value to fine-tune this client.
   Values are HSL channels without hsl(...), e.g. "222 62% 24%".
   Preview all themes at /theme-preview; switch with: npm run set-theme -- <client> <theme> */
:root {
${body}
}
${END}`;
}

/**
 * Inline style that scopes a theme to one element (used by /theme-preview).
 * @param {import("./themes.d.mts").Theme} theme
 */
export function themeToStyle(theme) {
  return Object.fromEntries(themeTokenNames.map((n) => [`--${n}`, theme.tokens[n]]));
}

/**
 * Token values declared in :root blocks of a CSS file, keyed without "--".
 * @param {string} css
 */
export function parseRootTokens(css) {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const tokens = {};
  for (const block of withoutComments.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const decl of block[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
      tokens[decl[1]] = decl[2].trim();
    }
  }
  return tokens;
}

/** @param {string} css */
export function hasThemeBlock(css) {
  return BLOCK.test(css);
}

/**
 * The built-in theme whose generated block appears unmodified in `css`, if any.
 * Undefined means the theme was customized (or never generated).
 * @param {string} css
 */
export function findMatchingTheme(css) {
  const block = css.match(BLOCK)?.[0];
  return block ? themes.find((theme) => themeToCss(theme) === block) : undefined;
}

/**
 * Replace the theme block in a globals.css. With `replaceUnmarkedRoot`, a file
 * without markers (older clients) has its first :root block replaced instead.
 * @param {string} css
 * @param {import("./themes.d.mts").Theme} theme
 * @param {{ replaceUnmarkedRoot?: boolean }} [options]
 */
export function applyThemeToGlobalsCss(css, theme, { replaceUnmarkedRoot = false } = {}) {
  const block = themeToCss(theme);
  if (BLOCK.test(css)) return css.replace(BLOCK, () => block);
  if (replaceUnmarkedRoot && /:root\s*\{[^}]*\}/.test(css)) {
    return css.replace(/:root\s*\{[^}]*\}/, () => block);
  }
  throw new Error(
    "No theme block found in globals.css (expected /* @theme:start ... */ ... /* @theme:end */)."
  );
}

// ---- color math -------------------------------------------------------------

/**
 * "222 62% 24%" -> [r, g, b] in 0..255
 * @param {string} channels
 */
export function hslChannelsToRgb(channels) {
  const match = channels.trim().match(/^(-?[\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!match) throw new Error(`Not an HSL channel value: "${channels}"`);
  const h = (((Number(match[1]) % 360) + 360) % 360) / 360;
  const s = Number(match[2]) / 100;
  const l = Number(match[3]) / 100;
  if (s === 0) return [l, l, l].map((v) => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((v) => Math.round(v * 255));
}

function luminance([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/**
 * WCAG contrast ratio between two HSL channel values (1..21).
 * @param {string} a
 * @param {string} b
 */
export function contrastRatio(a, b) {
  const [l1, l2] = [luminance(hslChannelsToRgb(a)), luminance(hslChannelsToRgb(b))].sort(
    (x, y) => y - x
  );
  return (l1 + 0.05) / (l2 + 0.05);
}

// Text pairs need 4.5:1 (WCAG AA, normal text); UI shapes need 3:1.
const contrastPairs = [
  ["Body text", "foreground", "background", 4.5],
  ["Primary button text", "primary-foreground", "primary", 4.5],
  ["Secondary button text", "secondary-foreground", "secondary", 4.5],
  ["Supporting text", "muted-foreground", "background", 4.5],
  ["Supporting text on muted sections", "muted-foreground", "muted", 4.5],
  ["Body text on muted sections", "foreground", "muted", 4.5],
  ["Accent button text", "accent-foreground", "accent", 4.5],
  ["Accent text (eyebrows)", "accent", "background", 4.5],
  ["Primary buttons against the page", "primary", "background", 3],
];

/**
 * WCAG AA checks for the token pairs ui-core actually renders together.
 * @param {Record<string, string>} tokens
 */
export function checkThemeContrast(tokens) {
  return contrastPairs.flatMap(([label, fg, bg, minimum]) => {
    if (!tokens[fg] || !tokens[bg]) return [];
    const ratio = contrastRatio(tokens[fg], tokens[bg]);
    return ratio + 1e-9 >= minimum
      ? []
      : [{ label, foreground: fg, background: bg, ratio: Math.round(ratio * 100) / 100, minimum }];
  });
}
