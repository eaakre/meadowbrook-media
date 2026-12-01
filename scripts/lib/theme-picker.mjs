import { createInterface } from "node:readline/promises";

import {
  defaultThemeId,
  hslChannelsToRgb,
  themes,
} from "../../packages/site-core/src/themes/themes.mjs";

/**
 * Map picker input to a theme: "" -> default, "2" -> second theme, "red" -> red.
 * Returns undefined for anything unrecognized.
 * @param {string} input
 */
export function resolveThemeChoice(input) {
  const value = input.trim().toLowerCase();
  if (value === "") return themes.find((t) => t.id === defaultThemeId);
  const index = Number(value);
  if (Number.isInteger(index) && index >= 1 && index <= themes.length) return themes[index - 1];
  return themes.find((t) => t.id === value || t.label.toLowerCase() === value);
}

function swatch(channels, color) {
  if (!color) return "";
  const [r, g, b] = hslChannelsToRgb(channels);
  return `\x1b[48;2;${r};${g};${b}m   \x1b[0m`;
}

/**
 * The numbered theme list, with true-color swatches (background, primary,
 * accent) when the terminal supports color.
 * @param {{ color?: boolean }} [options]
 */
export function formatThemeList({ color = false } = {}) {
  return themes
    .map((theme, i) => {
      const chips = color
        ? `${swatch(theme.tokens.background, color)}${swatch(theme.tokens.primary, color)}${swatch(theme.tokens.accent, color)} `
        : "";
      const isDefault = theme.id === defaultThemeId ? " (default)" : "";
      return `  ${i + 1}) ${chips}${theme.label}${isDefault} [${theme.id}] — ${theme.description}`;
    })
    .join("\n");
}

/**
 * Ask which theme to start from. Re-asks on invalid input.
 * @param {{ input: NodeJS.ReadableStream, output: NodeJS.WritableStream, clientName: string }} options
 */
export async function promptForTheme({ input, output, clientName }) {
  const color = Boolean(output.isTTY) && !process.env.NO_COLOR;
  output.write(
    `\nPick a starting theme for ${clientName} (fine-tune colors later in src/app/globals.css):\n` +
      `${formatThemeList({ color })}\n`
  );

  const rl = createInterface({ input, terminal: false });
  try {
    output.write("Theme [1]: ");
    for await (const answer of rl) {
      const theme = resolveThemeChoice(answer);
      if (theme) return theme;
      output.write(
        `  "${answer.trim()}" isn't one of the options — enter 1-${themes.length} or a theme id.\nTheme [1]: `
      );
    }
    throw new Error("No theme chosen (input closed).");
  } finally {
    rl.close();
  }
}
