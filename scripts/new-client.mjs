#!/usr/bin/env node
/**
 * Create a client from the starter template.
 *
 *   npm run new-client -- <client-name>                 # asks which theme to start from
 *   npm run new-client -- <client-name> --theme red     # non-interactive
 */
import { existsSync, cpSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import {
  applyThemeToGlobalsCss,
  defaultThemeId,
  getTheme,
  themes,
} from "../packages/site-core/src/themes/themes.mjs";
import { assertKebab, clientsDir, personalize, templateDir } from "./lib/shared.mjs";
import { promptForTheme } from "./lib/theme-picker.mjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { theme: { type: "string" } },
});
const name = positionals[0];

if (!name) {
  console.error("Usage: npm run new-client -- <client-folder-name> [--theme <id>]");
  console.error(`Themes: ${themes.map((t) => t.id).join(", ")}`);
  process.exit(1);
}

try {
  assertKebab(name, "Client name");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const destDir = path.join(clientsDir, name);

if (existsSync(destDir)) {
  console.error(`clients/${name} already exists.`);
  process.exit(1);
}

// Pick the theme before copying anything, so a cancelled prompt leaves nothing behind.
let theme;
if (flags.theme) {
  theme = getTheme(flags.theme);
  if (!theme) {
    console.error(`Unknown theme "${flags.theme}". Choose one of: ${themes.map((t) => t.id).join(", ")}`);
    process.exit(1);
  }
} else if (process.stdin.isTTY) {
  try {
    theme = await promptForTheme({ input: process.stdin, output: process.stdout, clientName: name });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
} else {
  theme = getTheme(defaultThemeId); // non-interactive (CI, piped): use the default
}

cpSync(templateDir, destDir, {
  recursive: true,
  filter: (src) =>
    !src.includes(`${path.sep}node_modules`) &&
    !src.includes(`${path.sep}.next`) &&
    !src.endsWith("tsconfig.tsbuildinfo") &&
    !src.endsWith("next-env.d.ts"),
});

// Rewrite template placeholders (package name, site name) in every text file.
const textExtensions = new Set([".ts", ".tsx", ".mjs", ".json", ".css", ".md"]);
for (const file of walk(destDir)) {
  if (!textExtensions.has(path.extname(file))) continue;
  const original = readFileSync(file, "utf8");
  const updated = personalize(original, name);
  if (updated !== original) writeFileSync(file, updated);
}

const globalsPath = path.join(destDir, "src", "app", "globals.css");
writeFileSync(globalsPath, applyThemeToGlobalsCss(readFileSync(globalsPath, "utf8"), theme));

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

console.log(`\nCreated clients/${name} from templates/starter-template with the "${theme.label}" theme.`);
console.log(`Next steps:`);
console.log(`  1. cd clients/${name} && cp .env.local.example .env.local`);
console.log(`  2. Fill in the Sanity project ID/dataset for this client.`);
console.log(`  3. npm install (from repo root) to link the @meadowbrook/* packages.`);
console.log(`  4. npm run dev --workspace=${name}   (compare themes at http://localhost:3000/theme-preview)`);
console.log(`  5. Customize: npm run generate -- module ${name} <module-name>  (see npm run generate -- --help)`);
