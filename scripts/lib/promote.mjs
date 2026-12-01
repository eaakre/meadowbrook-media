import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { insertAtMarker, sharedTypeNames } from "./generate.mjs";
import { checkModulePortability, clientNamesFor } from "./module-portability.mjs";
import { assertKebab, rootDir, toCamel, toPascal, toPosix, toTitle } from "./shared.mjs";

/** The registry lines `npm run generate -- module` writes into a client. */
function clientRegistryLines(t) {
  return [
    {
      file: "src/sanity/schemas.ts",
      lines: [`import { ${t.camel}Module } from "../modules/${t.kebab}/schema";`, `${t.camel}Module,`],
    },
    {
      file: "src/modules/renderers.tsx",
      lines: [
        `import { ${t.camel}Renderer } from "./${t.kebab}/renderer";`,
        `${t.moduleType}: ${t.camel}Renderer,`,
      ],
    },
    {
      file: "test/fixtures.ts",
      lines: [
        `import { ${t.camel}Fixture } from "@/modules/${t.kebab}/fixture";`,
        `${t.moduleType}: ${t.camel}Fixture,`,
      ],
    },
  ];
}

/** The lines that register the module in @meadowbrook/modules. */
function libraryRegistryEdits(t) {
  return [
    {
      file: "src/schemas.ts",
      edits: [
        ["imports", `import { ${t.camel}Module } from "./${t.kebab}/schema";`],
        ["modules", `${t.camel}Module,`],
      ],
    },
    {
      file: "src/renderers.tsx",
      edits: [
        ["imports", `import { ${t.camel}Renderer } from "./${t.kebab}/renderer";`],
        ["renderers", `${t.moduleType}: ${t.camel}Renderer,`],
      ],
    },
    {
      file: "src/fixtures.ts",
      edits: [
        ["imports", `import { ${t.camel}Fixture } from "./${t.kebab}/fixture";`],
        ["module-fixtures", `${t.moduleType}: ${t.camel}Fixture,`],
      ],
    },
  ];
}

function removeLine(content, line, file) {
  const lines = content.split("\n");
  const index = lines.findIndex((l) => l.trim() === line);
  if (index === -1) {
    throw new Error(
      `Expected to find \`${line}\` in ${file} but it isn't there (was the registry edited by hand?). ` +
        `Restore that line, or promote manually: move the folder, then move its registry entries.`
    );
  }
  lines.splice(index, 1);
  return lines.join("\n");
}

function listSourceFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : listSourceFiles(full);
    return /\.(tsx?|mjs)$/.test(entry.name) ? [full] : [];
  });
}

/**
 * Point a client's remaining imports of the module (preview pages, custom
 * code reusing its component or types) at its new home in the library.
 */
export function rewriteModuleImports(source, file, moduleDir, kebab) {
  return source.replace(/(from\s*|import\(\s*|import\s+)(["'])([^"']+)\2/g, (match, lead, quote, spec) => {
    let rest;
    if (spec === `@/modules/${kebab}` || spec.startsWith(`@/modules/${kebab}/`)) {
      rest = spec.slice(`@/modules/${kebab}`.length);
    } else if (spec.startsWith(".")) {
      const target = path.resolve(path.dirname(file), spec);
      if (target !== moduleDir && !target.startsWith(moduleDir + path.sep)) return match;
      rest = target.slice(moduleDir.length).split(path.sep).join("/");
    } else {
      return match;
    }
    return `${lead}${quote}@meadowbrook/modules/${kebab}${rest}${quote}`;
  });
}

/** Other clients that define a module with the same _type would collide once it's shared. */
function clientsDefining(moduleType, clientDirs) {
  return clientDirs.filter((dir) => {
    const modulesDir = path.join(dir, "src", "modules");
    if (!existsSync(modulesDir)) return false;
    return readdirSync(modulesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .some((e) => {
        const schema = path.join(modulesDir, e.name, "schema.ts");
        return existsSync(schema) && readFileSync(schema, "utf8").includes(`name: "${moduleType}"`);
      });
  });
}

/**
 * Move a client module into the shared @meadowbrook/modules library, so every
 * client gets it. The folder moves unchanged, so its `_type` and fields stay
 * the same and the origin client's existing Sanity content keeps working.
 *
 * All checks run before anything is written.
 */
export function promoteModule({
  clientDir,
  moduleName,
  libraryDir = path.join(rootDir, "packages", "modules"),
  otherClientDirs = [],
  baseSchemasDir = path.join(rootDir, "packages", "sanity-schemas", "src"),
}) {
  assertKebab(moduleName, "Module name");
  const kebab = moduleName.replace(/-module$/, "");
  const t = {
    kebab,
    camel: toCamel(kebab),
    Pascal: toPascal(kebab),
    Title: toTitle(kebab),
    moduleType: `${toCamel(kebab)}Module`,
  };

  const moduleDir = path.join(clientDir, "src", "modules", kebab);
  const destDir = path.join(libraryDir, "src", kebab);

  // ---- pre-flight ---------------------------------------------------------
  if (!existsSync(moduleDir)) {
    throw new Error(`${path.relative(rootDir, moduleDir)} doesn't exist.`);
  }

  const report = checkModulePortability({ moduleDir, clientNames: clientNamesFor(clientDir) });
  if (report.clientOnly) {
    throw new Error(
      `${kebab} is marked client-only ("${report.clientOnly}"). Remove the @portability comment from schema.ts if that's changed.`
    );
  }
  if (report.errors.length) {
    throw new Error(
      `${kebab} can't be moved as-is:\n` + report.errors.map((e) => `  - ${e}`).join("\n") +
        "\nFix these (npm run check-modules shows the full report), then try again."
    );
  }

  if (existsSync(destDir)) throw new Error(`${path.relative(rootDir, destDir)} already exists.`);
  if (sharedTypeNames([baseSchemasDir, path.join(libraryDir, "src")]).has(t.moduleType)) {
    throw new Error(`A shared module named "${t.moduleType}" already exists.`);
  }
  const conflicts = clientsDefining(t.moduleType, otherClientDirs);
  if (conflicts.length) {
    throw new Error(
      `${conflicts.map((d) => `clients/${path.basename(d)}`).join(", ")} also define${conflicts.length === 1 ? "s" : ""} ` +
        `"${t.moduleType}". Once shared, the names would collide — rename one of them first.`
    );
  }

  const clientUpdates = clientRegistryLines(t).map(({ file, lines }) => {
    const full = path.join(clientDir, file);
    let content = readFileSync(full, "utf8");
    for (const line of lines) content = removeLine(content, line, file);
    return { full, content };
  });

  // Other client files that import from the module folder (e.g. preview pages)
  const registryFiles = new Set(clientRegistryLines(t).map(({ file }) => path.join(clientDir, file)));
  const referenceUpdates = ["src", "test"]
    .flatMap((dir) => listSourceFiles(path.join(clientDir, dir)))
    .filter((file) => !file.startsWith(moduleDir + path.sep) && !registryFiles.has(file))
    .map((full) => {
      const before = readFileSync(full, "utf8");
      return { full, content: rewriteModuleImports(before, full, moduleDir, kebab), before };
    })
    .filter(({ content, before }) => content !== before);

  const libraryUpdates = libraryRegistryEdits(t).map(({ file, edits }) => {
    const full = path.join(libraryDir, file);
    let content = readFileSync(full, "utf8");
    for (const [marker, line] of edits) content = insertAtMarker(content, marker, line, file);
    return { full, content };
  });

  // npm packages the module uses that the library doesn't have yet
  const libraryPkgPath = path.join(libraryDir, "package.json");
  const libraryPkg = JSON.parse(readFileSync(libraryPkgPath, "utf8"));
  const clientPkg = JSON.parse(readFileSync(path.join(clientDir, "package.json"), "utf8"));
  const addedPackages = (report.extraPackages ?? []).map((dep) => {
    const version = clientPkg.dependencies?.[dep] ?? clientPkg.devDependencies?.[dep] ?? "*";
    return [dep, version];
  });

  // ---- write --------------------------------------------------------------
  try {
    renameSync(moduleDir, destDir);
  } catch {
    cpSync(moduleDir, destDir, { recursive: true });
    rmSync(moduleDir, { recursive: true, force: true });
  }
  for (const { full, content } of [...clientUpdates, ...referenceUpdates, ...libraryUpdates]) {
    writeFileSync(full, content);
  }
  if (addedPackages.length) {
    libraryPkg.dependencies = Object.fromEntries(
      Object.entries({ ...libraryPkg.dependencies, ...Object.fromEntries(addedPackages) }).sort(([a], [b]) =>
        a.localeCompare(b)
      )
    );
    writeFileSync(libraryPkgPath, JSON.stringify(libraryPkg, null, 2) + "\n");
  }

  return {
    tokens: t,
    from: toPosix(path.relative(rootDir, moduleDir)),
    to: toPosix(path.relative(rootDir, destDir)),
    updated: [...clientUpdates, ...libraryUpdates].map(({ full }) => toPosix(path.relative(rootDir, full))),
    rewritten: referenceUpdates.map(({ full }) => toPosix(path.relative(rootDir, full))),
    addedPackages,
    warnings: report.warnings,
  };
}
