import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

// @ts-expect-error -- plain .mjs module without type declarations
import { generate } from "../lib/generate.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { templateDir } from "../lib/shared.mjs";

let clientDir: string;

// Only the built-in schemas, so the real @meadowbrook/modules library's
// contents (e.g. a promoted "menu") don't affect these tests.
const baseOnly = [path.join(templateDir, "../../packages/sanity-schemas/src")];
const gen = (options: { kind: string; name: string }) =>
  generate({ ...options, clientDir, sharedDirs: baseOnly });

const read = (file: string) => readFileSync(path.join(clientDir, file), "utf8");

/** The literal body of `export const <name> ... = [ ... ];` (or `= { ... };`). */
function registryEntries(file: string, exportName: string) {
  const content = read(file);
  const start = content.indexOf(`export const ${exportName}`);
  const match = /= ([[{])/.exec(content.slice(start))!;
  const open = start + match.index;
  const close = content.indexOf(match[1] === "[" ? "];" : "};", open);
  return content.slice(open, close);
}

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)]
  );
}

beforeEach(() => {
  clientDir = path.join(mkdtempSync(path.join(tmpdir(), "mb-generate-")), "client");
  cpSync(templateDir, clientDir, {
    recursive: true,
    filter: (src: string) => !src.includes("node_modules") && !src.includes(".next"),
  });
});

afterEach(() => {
  rmSync(path.dirname(clientDir), { recursive: true, force: true });
});

describe("generate module", () => {
  it("scaffolds schema, component, fixture and test", () => {
    const result = gen({ kind: "module", name: "pricing-table" });

    expect(result.created.sort()).toEqual([
      "src/modules/pricing-table/PricingTable.test.tsx",
      "src/modules/pricing-table/PricingTable.tsx",
      "src/modules/pricing-table/fixture.ts",
      "src/modules/pricing-table/renderer.tsx",
      "src/modules/pricing-table/schema.ts",
      "src/modules/pricing-table/types.ts",
    ]);
    expect(read("src/modules/pricing-table/schema.ts")).toContain('name: "pricingTableModule"');
    expect(read("src/modules/pricing-table/PricingTable.tsx")).toContain("export function PricingTable(");
  });

  it("registers the module in all three registries", () => {
    const result = gen({ kind: "module", name: "pricing-table" });
    expect(result.updated).toEqual([
      "src/sanity/schemas.ts",
      "src/modules/renderers.tsx",
      "test/fixtures.ts",
    ]);

    const schemas = read("src/sanity/schemas.ts");
    expect(schemas).toContain('import { pricingTableModule } from "../modules/pricing-table/schema";');
    expect(registryEntries("src/sanity/schemas.ts", "customModuleSchemas")).toContain("pricingTableModule,");

    const renderers = read("src/modules/renderers.tsx");
    expect(renderers).toContain('import { pricingTableRenderer } from "./pricing-table/renderer";');
    expect(renderers).toContain("pricingTableModule: pricingTableRenderer,");

    expect(registryEntries("test/fixtures.ts", "customModuleFixtures")).toContain(
      "pricingTableModule: pricingTableFixture,"
    );
  });

  it("keeps markers so multiple modules can be added", () => {
    gen({ kind: "module", name: "pricing-table" });
    gen({ kind: "module", name: "menu" });

    const renderers = read("src/modules/renderers.tsx");
    expect(renderers).toContain("pricingTableModule: pricingTableRenderer,");
    expect(renderers).toContain("menuModule: menuRenderer,");
    expect(renderers).toContain("// @generated:renderers");
  });

  it("scaffolds modules that only import from their own folder and shared packages", () => {
    gen({ kind: "module", name: "pricing-table" });
    const dir = path.join(clientDir, "src/modules/pricing-table");
    for (const file of listFiles(dir)) {
      const imports = Array.from(readFileSync(file, "utf8").matchAll(/from "([^"]+)"/g), (m) => m[1]);
      expect(imports.filter((i) => i.startsWith("@/") || i.startsWith("../")), file).toEqual([]);
    }
  });

  it("refuses names that collide with promoted library modules", () => {
    expect(() =>
      generate({
        kind: "module",
        clientDir,
        name: "menu",
        sharedDirs: [path.join(templateDir, "../../scripts/test/fixtures/library-with-menu")],
      })
    ).toThrow(/menuModule" is already a shared schema type/);
  });

  it('strips a trailing "-module" from the name', () => {
    gen({ kind: "module", name: "menu-module" });
    expect(existsSync(path.join(clientDir, "src/modules/menu/schema.ts"))).toBe(true);
    expect(read("src/modules/menu/schema.ts")).toContain('name: "menuModule"');
  });

  it("refuses to overwrite an existing module", () => {
    gen({ kind: "module", name: "menu" });
    expect(() => gen({ kind: "module", name: "menu" })).toThrow(/already exists/);
  });

  it("refuses names that collide with shared schema types", () => {
    expect(() => gen({ kind: "module", name: "hero" })).toThrow(
      /heroModule" is already a shared schema type.*override/
    );
  });

  it("writes nothing if a registry marker is missing", () => {
    const file = path.join(clientDir, "src/modules/renderers.tsx");
    writeFileSync(file, readFileSync(file, "utf8").replace("// @generated:renderers", ""));
    const schemasBefore = read("src/sanity/schemas.ts");

    expect(() => gen({ kind: "module", name: "menu" })).toThrow(
      /@generated:renderers" marker/
    );
    expect(existsSync(path.join(clientDir, "src/modules/menu"))).toBe(false);
    expect(read("src/sanity/schemas.ts")).toBe(schemasBefore);
  });

  it("points at sync-clients when a registry file is missing", () => {
    rmSync(path.join(clientDir, "test/fixtures.ts"));
    expect(() => gen({ kind: "module", name: "menu" })).toThrow(/sync-clients/);
  });
});

describe("generate component", () => {
  it("scaffolds a component and test without touching registries", () => {
    const result = gen({ kind: "component", name: "team-card" });
    expect(result.created.sort()).toEqual([
      "src/components/TeamCard.test.tsx",
      "src/components/TeamCard.tsx",
    ]);
    expect(result.updated).toEqual([]);
  });
});

describe("generate document", () => {
  it("scaffolds schema, fixture and test, and registers them", () => {
    const result = gen({ kind: "document", name: "team-member" });
    expect(result.created.sort()).toEqual([
      "src/sanity/documents/team-member.fixture.ts",
      "src/sanity/documents/team-member.test.ts",
      "src/sanity/documents/team-member.ts",
    ]);
    expect(registryEntries("src/sanity/schemas.ts", "customSchemaTypes")).toContain("teamMember,");
    expect(registryEntries("test/fixtures.ts", "customDocumentFixtures")).toContain("teamMemberFixture,");
  });

  it("refuses shared document names", () => {
    expect(() => gen({ kind: "document", name: "page" })).toThrow(/already a shared/);
  });
});

describe("generate preview-page", () => {
  it("scaffolds a sample page and registers it", () => {
    const result = gen({ kind: "preview-page", name: "long-copy" });
    expect(result.created).toEqual(["src/preview/pages/long-copy.ts"]);
    expect(result.updated).toEqual(["src/preview/pages.ts"]);
    expect(read("src/preview/pages/long-copy.ts")).toContain('slug: "long-copy"');
    expect(registryEntries("src/preview/pages.ts", "previewPages")).toContain("longCopyPreviewPage,");
  });
});

describe("input validation", () => {
  it.each(["PricingTable", "pricing table", "pricing_table", "-menu", ""])(
    "rejects non-kebab name %j",
    (name) => {
      expect(() => generate({ kind: "module", clientDir, name })).toThrow(/kebab-case/);
    }
  );

  it("rejects unknown kinds", () => {
    expect(() => gen({ kind: "widget", name: "x" })).toThrow(/Unknown kind/);
  });
});

it("leaves no unreplaced template tokens in any generated file", () => {
  gen({ kind: "module", name: "pricing-table" });
  gen({ kind: "component", name: "team-card" });
  gen({ kind: "document", name: "team-member" });

  const leftovers = listFiles(path.join(clientDir, "src"))
    .concat(listFiles(path.join(clientDir, "test")))
    .filter((file) => /__(kebab|camel|Pascal|Title|moduleType)__/.test(readFileSync(file, "utf8")));
  expect(leftovers).toEqual([]);
});
