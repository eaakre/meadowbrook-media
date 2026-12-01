import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { assertKebab, rootDir, toCamel, toPascal, toPosix, toTitle } from "./shared.mjs";

const generatorsDir = path.join(rootDir, "scripts", "generators");
const sharedSchemaDirs = [
  path.join(rootDir, "packages", "sanity-schemas", "src"), // built-in modules
  path.join(rootDir, "packages", "modules", "src"), // promoted modules library
];

/**
 * Each kind: where its scaffold files go, and which registry files get a line
 * inserted at which `// @generated:<marker>` comment.
 */
export const kinds = {
  module: {
    description: "Page-builder module: Sanity schema + component + fixture + tests, registered everywhere",
    targetDir: (t) => `src/modules/${t.kebab}`,
    typeName: (t) => t.moduleType,
    registry: (t) => [
      {
        file: "src/sanity/schemas.ts",
        edits: [
          ["imports", `import { ${t.camel}Module } from "../modules/${t.kebab}/schema";`],
          ["modules", `${t.camel}Module,`],
        ],
      },
      {
        file: "src/modules/renderers.tsx",
        edits: [
          ["imports", `import { ${t.camel}Renderer } from "./${t.kebab}/renderer";`],
          ["renderers", `${t.moduleType}: ${t.camel}Renderer,`],
        ],
      },
      {
        file: "test/fixtures.ts",
        edits: [
          ["imports", `import { ${t.camel}Fixture } from "@/modules/${t.kebab}/fixture";`],
          ["module-fixtures", `${t.moduleType}: ${t.camel}Fixture,`],
        ],
      },
    ],
  },
  component: {
    description: "Plain client component + unit test (not CMS-backed)",
    targetDir: () => "src/components",
    typeName: () => null,
    registry: () => [],
  },
  "preview-page": {
    description: "Sample page of hand-written content for /module-preview/<name> (no Sanity)",
    targetDir: () => "src/preview/pages",
    typeName: () => null,
    registry: (t) => [
      {
        file: "src/preview/pages.ts",
        edits: [
          ["imports", `import { ${t.camel}PreviewPage } from "./pages/${t.kebab}";`],
          ["pages", `${t.camel}PreviewPage,`],
        ],
      },
    ],
  },
  document: {
    description: "Sanity document type + fixture + schema tests, registered in the studio",
    targetDir: () => "src/sanity/documents",
    typeName: (t) => t.camel,
    registry: (t) => [
      {
        file: "src/sanity/schemas.ts",
        edits: [
          ["imports", `import { ${t.camel} } from "./documents/${t.kebab}";`],
          ["types", `${t.camel},`],
        ],
      },
      {
        file: "test/fixtures.ts",
        edits: [
          ["imports", `import { ${t.camel}Fixture } from "@/sanity/documents/${t.kebab}.fixture";`],
          ["document-fixtures", `${t.camel}Fixture,`],
        ],
      },
    ],
  },
};

function tokensFor(kebab) {
  return {
    kebab,
    camel: toCamel(kebab),
    Pascal: toPascal(kebab),
    Title: toTitle(kebab),
    moduleType: `${toCamel(kebab)}Module`,
  };
}

function fill(text, t) {
  return text
    .replaceAll("__kebab__", t.kebab)
    .replaceAll("__camel__", t.camel)
    .replaceAll("__Pascal__", t.Pascal)
    .replaceAll("__Title__", t.Title)
    .replaceAll("__moduleType__", t.moduleType);
}

/**
 * Type names already defined by shared packages: @meadowbrook/sanity-schemas
 * (page, seo, heroModule, ...) and the @meadowbrook/modules library.
 */
export function sharedTypeNames(dirs = sharedSchemaDirs) {
  const names = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
        const source = readFileSync(full, "utf8");
        for (const match of source.matchAll(/(?:defineType\(\{|return defineType\(\{)\s*name:\s*"(\w+)"/g)) {
          names.add(match[1]);
        }
      }
    }
  };
  for (const dir of dirs) if (existsSync(dir)) walk(dir);
  return names;
}

export function insertAtMarker(content, marker, line, file) {
  const lines = content.split("\n");
  const index = lines.findIndex((l) => l.trim() === `// @generated:${marker}`);
  if (index === -1) {
    throw new Error(
      `Couldn't find the "// @generated:${marker}" marker in ${file}. ` +
        `Restore it (see templates/starter-template/${file}) or run \`npm run sync-clients\` if the file is missing.`
    );
  }
  const indent = lines[index].match(/^\s*/)[0];
  lines.splice(index, 0, indent + line);
  return lines.join("\n");
}

/**
 * Scaffold `kind` named `rawName` into a client folder.
 * All checks run before anything is written, so a failed run leaves no partial output.
 * Returns { created, updated } as client-relative paths.
 */
export function generate({ kind, clientDir, name: rawName, sharedDirs = sharedSchemaDirs }) {
  const spec = kinds[kind];
  if (!spec) {
    throw new Error(`Unknown kind "${kind}". Expected one of: ${Object.keys(kinds).join(", ")}.`);
  }
  if (!existsSync(path.join(clientDir, "package.json"))) {
    throw new Error(`${clientDir} is not a client folder (no package.json).`);
  }

  assertKebab(rawName, "Name");
  // "pricing-table-module" -> "pricing-table" (the Module suffix is added for you)
  const kebab = kind === "module" ? rawName.replace(/-module$/, "") : rawName;
  const t = tokensFor(kebab);

  // ---- pre-flight -------------------------------------------------------
  const typeName = spec.typeName(t);
  if (typeName && sharedTypeNames(sharedDirs).has(typeName)) {
    throw new Error(
      `"${typeName}" is already a shared schema type (@meadowbrook/sanity-schemas or @meadowbrook/modules). ` +
        (kind === "module"
          ? `To change how it renders for this client only, add an override to src/modules/renderers.tsx.`
          : `Pick a different name.`)
    );
  }

  const templateDir = path.join(generatorsDir, kind);
  const targetDir = path.join(clientDir, spec.targetDir(t));
  const outputs = readdirSync(templateDir)
    .filter((f) => f.endsWith(".tpl"))
    .map((f) => ({
      template: path.join(templateDir, f),
      target: path.join(targetDir, fill(f.replace(/\.tpl$/, ""), t)),
    }));

  for (const { target } of outputs) {
    if (existsSync(target)) {
      throw new Error(`${path.relative(clientDir, target)} already exists.`);
    }
  }

  const registryUpdates = spec.registry(t).map((entry) => {
    const file = path.join(clientDir, entry.file);
    if (!existsSync(file)) {
      throw new Error(
        `${entry.file} is missing. Run \`npm run sync-clients\` to add the registry files to this client.`
      );
    }
    let content = readFileSync(file, "utf8");
    if (entry.edits.some(([, line]) => content.includes(line))) {
      throw new Error(`${typeName ?? t.Pascal} is already registered in ${entry.file}.`);
    }
    for (const [marker, line] of entry.edits) {
      content = insertAtMarker(content, marker, line, entry.file);
    }
    return { file, relative: entry.file, content };
  });

  // ---- write ------------------------------------------------------------
  mkdirSync(targetDir, { recursive: true });
  for (const { template, target } of outputs) {
    writeFileSync(target, fill(readFileSync(template, "utf8"), t));
  }
  for (const { file, content } of registryUpdates) {
    writeFileSync(file, content);
  }

  return {
    tokens: t,
    created: outputs.map(({ target }) => toPosix(path.relative(clientDir, target))),
    updated: registryUpdates.map(({ relative }) => relative),
  };
}
