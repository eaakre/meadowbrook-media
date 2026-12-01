import { builtinModules } from "node:module";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { rootDir, toCamel, toPascal, toTitle } from "./shared.mjs";

/**
 * A module is "portable" when its folder can move to @meadowbrook/modules
 * unchanged and still make sense for any client.
 *
 * errors   — the folder can't be moved as-is (promotion refuses)
 * warnings — it would move, but it isn't generic yet (other clients would
 *            inherit this client's colors/copy/name, or it needs new deps)
 *
 * A module that is deliberately bespoke opts out with a comment in schema.ts:
 *   // @portability client-only: talks to Acme's booking API
 */

const libraryPkgPath = path.join(rootDir, "packages", "modules", "package.json");
const rootPkgPath = path.join(rootDir, "package.json");

const SANITY_ONLY = /^(sanity|next-sanity|@sanity\/|@meadowbrook\/site-core)/;
const PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline|shadow|decoration|placeholder)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b|-\[(?:#|rgb|hsl)[^\]]*\]|["'`]#[0-9a-fA-F]{3,8}["'`]/g;

function packageName(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

/** Packages a shared module may import without new dependencies. */
function availablePackages() {
  const names = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));
  for (const pkgPath of [libraryPkgPath, rootPkgPath]) {
    if (!existsSync(pkgPath)) continue;
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    for (const section of ["dependencies", "peerDependencies", "devDependencies"]) {
      for (const dep of Object.keys(pkg[section] ?? {})) names.add(dep);
    }
  }
  for (const dep of ["@meadowbrook/modules", "@meadowbrook/sanity-schemas", "@meadowbrook/test-utils"]) {
    names.add(dep);
  }
  return names;
}

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
  );
}

function importsOf(source) {
  const specs = [];
  for (const re of [
    /(?:import|export)\s[^;]*?from\s*["']([^"']+)["']/g,
    /import\s*["']([^"']+)["']/g,
    /import\(\s*["']([^"']+)["']\s*\)/g,
  ]) {
    for (const match of source.matchAll(re)) specs.push(match[1]);
  }
  return specs;
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/**
 * @param {{ moduleDir: string, clientNames?: string[] }} options
 *   clientNames: names that identify the client (folder name, site name) —
 *   finding them inside a module means it isn't generic.
 */
export function checkModulePortability({ moduleDir, clientNames = [] }) {
  const kebab = path.basename(moduleDir);
  const t = { camel: toCamel(kebab), Pascal: toPascal(kebab), moduleType: `${toCamel(kebab)}Module` };
  const result = { module: kebab, moduleType: t.moduleType, clientOnly: null, errors: [], warnings: [] };
  const rel = (file) => path.relative(moduleDir, file);

  const schemaPath = path.join(moduleDir, "schema.ts");
  const schemaSource = existsSync(schemaPath) ? readFileSync(schemaPath, "utf8") : "";
  const optOut = schemaSource.match(/@portability\s+client-only:?\s*(.*)/);
  if (optOut) {
    result.clientOnly = optOut[1].trim() || "no reason given";
    return result;
  }

  // ---- structure: the files promotion moves and registers -------------------
  const required = ["schema.ts", `${t.Pascal}.tsx`, "renderer.tsx", "types.ts", "fixture.ts"];
  for (const file of required) {
    if (!existsSync(path.join(moduleDir, file))) result.errors.push(`missing ${file}`);
  }
  if (!existsSync(path.join(moduleDir, `${t.Pascal}.test.tsx`))) {
    result.warnings.push(`no ${t.Pascal}.test.tsx — shared modules should arrive with tests`);
  }

  const schemaName = stripComments(schemaSource).match(/name:\s*["'](\w+)["']/)?.[1];
  if (schemaSource && schemaName !== t.moduleType) {
    result.errors.push(
      `schema.ts defines "${schemaName}" but the folder name implies "${t.moduleType}" — ` +
        `rename one so they match (the registries rely on it)`
    );
  }

  // ---- imports: everything must resolve from any location -------------------
  const available = availablePackages();
  const extraPackages = new Set();
  const files = listFiles(moduleDir).filter((f) => /\.(tsx?|mjs|js)$/.test(f));

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const spec of importsOf(source)) {
      if (spec.startsWith("@/")) {
        result.errors.push(`${rel(file)} imports "${spec}" (client path alias — only works inside this client)`);
      } else if (spec.startsWith(".")) {
        const target = path.resolve(path.dirname(file), spec);
        if (!target.startsWith(moduleDir + path.sep) && target !== moduleDir) {
          result.errors.push(`${rel(file)} imports "${spec}" from outside the module folder`);
        }
      } else if (!available.has(packageName(spec))) {
        extraPackages.add(packageName(spec));
      }
    }

    const isComponent = path.basename(file) === `${t.Pascal}.tsx`;
    if (isComponent) {
      for (const spec of importsOf(source).filter((s) => SANITY_ONLY.test(s))) {
        result.warnings.push(
          `${rel(file)} imports "${spec}" — keep the component presentational and map Sanity data in renderer.tsx`
        );
      }
    }

    // ---- genericness: things other clients would inherit ---------------------
    const isTest = /\.test\.tsx?$/.test(file);
    if (!isTest && file.endsWith(".tsx")) {
      const code = stripComments(source);
      const colors = [...new Set(Array.from(code.matchAll(PALETTE), (m) => m[0]))];
      if (colors.length) {
        result.warnings.push(
          `${rel(file)} hardcodes colors (${colors.slice(0, 4).join(", ")}) — use theme tokens ` +
            `(bg-primary, text-accent, text-muted-foreground, ...) so it follows each client's theme`
        );
      }
      if (isComponent) {
        // JSX text between tags, with {expressions} removed; leftovers with
        // unbalanced braces are code (e.g. ") : null}"), not copy.
        const copy = Array.from(code.matchAll(/>([^<>]+)</g), (m) => m[1].replace(/\{[^{}]*\}/g, " "))
          .filter((text) => !/[{}]/.test(text) && /[A-Za-z]{3,}/.test(text))
          .map((text) => text.replace(/\s+/g, " ").trim());
        if (copy.length) {
          result.warnings.push(
            `${rel(file)} hardcodes text (${copy.slice(0, 3).map((c) => `"${c}"`).join(", ")}) — ` +
              `make it a schema field (with an initialValue) so other clients can change it`
          );
        }
      }
    }

    if (!isTest) {
      for (const name of clientNames.filter(Boolean)) {
        if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(source)) {
          result.warnings.push(`${rel(file)} mentions the client ("${name}") — shared code shouldn't`);
        }
      }
    }
  }

  for (const pkg of extraPackages) {
    result.warnings.push(
      `uses npm package "${pkg}", which @meadowbrook/modules doesn't depend on yet (promotion adds it)`
    );
  }
  result.extraPackages = [...extraPackages];
  return result;
}

/** Identifying names for a client folder: kebab, Title Case, PascalCase, and its site name. */
export function clientNamesFor(clientDir) {
  const kebab = path.basename(clientDir);
  const names = new Set([kebab, toTitle(kebab), toPascal(kebab)]);
  const siteConfig = path.join(clientDir, "src", "site.config.ts");
  if (existsSync(siteConfig)) {
    const siteName = readFileSync(siteConfig, "utf8").match(/name:\s*["']([^"']+)["']/)?.[1];
    if (siteName) names.add(siteName);
  }
  return [...names];
}
