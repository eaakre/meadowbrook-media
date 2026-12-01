#!/usr/bin/env node
/**
 * Switch an existing client to one of the built-in themes.
 *
 *   npm run set-theme -- <client>                # asks which theme
 *   npm run set-theme -- <client> <theme>        # e.g. npm run set-theme -- acme-co black
 *   npm run set-theme -- <client> <theme> --force   # overwrite a fine-tuned theme
 *
 * Only the /* @theme:start ... @theme:end *\/ block in src/app/globals.css is
 * replaced. If that block was hand-edited (or the file predates theme markers),
 * --force is required, since the fine-tuned values will be lost.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { getTheme, themes } from "../packages/site-core/src/themes/themes.mjs";
import { setThemeInFile } from "./lib/set-theme.mjs";
import { clientsDir } from "./lib/shared.mjs";
import { promptForTheme } from "./lib/theme-picker.mjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { force: { type: "boolean", default: false } },
});
const [client, themeId] = positionals;

if (!client) {
  console.error("Usage: npm run set-theme -- <client> [theme] [--force]");
  console.error(`Themes: ${themes.map((t) => t.id).join(", ")}`);
  process.exit(1);
}

const globalsPath = path.join(clientsDir, client, "src", "app", "globals.css");
if (!existsSync(globalsPath)) {
  console.error(`clients/${client}/src/app/globals.css not found.`);
  process.exit(1);
}

let theme;
if (themeId) {
  theme = getTheme(themeId);
  if (!theme) {
    console.error(`Unknown theme "${themeId}". Choose one of: ${themes.map((t) => t.id).join(", ")}`);
    process.exit(1);
  }
} else if (process.stdin.isTTY) {
  theme = await promptForTheme({ input: process.stdin, output: process.stdout, clientName: client });
} else {
  console.error("No theme given. Usage: npm run set-theme -- <client> <theme>");
  process.exit(1);
}

try {
  const { changed, previous } = setThemeInFile({ globalsPath, theme, force: flags.force });
  if (!changed) {
    console.log(`clients/${client} already uses the "${theme.label}" theme.`);
  } else {
    console.log(
      `clients/${client}: ${previous ? `"${previous.label}"` : "custom theme"} -> "${theme.label}". ` +
        "Fine-tune it in src/app/globals.css."
    );
  }
} catch (error) {
  console.error(`clients/${client}: ${error.message}`);
  process.exit(1);
}
