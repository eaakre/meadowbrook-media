import { fileURLToPath } from "node:url";
import path from "node:path";

export const rootDir = path.resolve(fileURLToPath(import.meta.url), "../../..");
export const templateDir = path.join(rootDir, "templates", "starter-template");
export const clientsDir = path.join(rootDir, "clients");

/** Report paths with forward slashes on every OS. */
export const toPosix = (p) => p.split(path.sep).join("/");

/**
 * Infrastructure files that must stay byte-identical to the template in every
 * client. Per-client customization happens through the seed files below,
 * never by editing these.
 */
export const syncedFiles = [
  "next.config.mjs",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "tsconfig.json",
  "sanity.cli.ts",
  "sanity.config.ts",
  "vitest.config.ts",
  "src/app/(site)/page.tsx",
  "src/app/(site)/[slug]/page.tsx",
  "src/app/api/contact/route.ts",
  "src/app/robots.ts",
  "src/app/sitemap.ts",
  "src/app/studio/[[...tool]]/page.tsx",
  "src/app/theme-preview/page.tsx",
  "src/app/(site)/module-preview/page.tsx",
  "src/app/(site)/module-preview/[page]/page.tsx",
  "src/preview/routes.ts",
  "test/contract.test.tsx",
];

/**
 * Per-client files the synced files depend on. Created from the template when
 * missing (so older clients can be upgraded), never overwritten.
 */
export const seedFiles = [
  "src/site.config.ts",
  "src/sanity/schemas.ts",
  "src/modules/renderers.tsx",
  "test/fixtures.ts",
  "src/preview/pages.ts",
];

const KEBAB = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export function assertKebab(value, label) {
  if (!value || !KEBAB.test(value)) {
    throw new Error(
      `${label} must be kebab-case (lowercase letters/digits separated by dashes), got "${value ?? ""}".`
    );
  }
}

const words = (kebab) => kebab.split("-");
export const toTitle = (kebab) => words(kebab).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
export const toPascal = (kebab) => words(kebab).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
export const toCamel = (kebab) => {
  const pascal = toPascal(kebab);
  return pascal[0].toLowerCase() + pascal.slice(1);
};

/** Replace template placeholders with a client's names. */
export function personalize(content, clientName) {
  return content
    .replaceAll("client-starter-template", clientName)
    .replaceAll("Client Starter Template", toTitle(clientName))
    .replaceAll("Client Name", toTitle(clientName));
}
