import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

// @ts-expect-error -- plain .mjs module without type declarations
import { generate } from "../lib/generate.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { promoteModule } from "../lib/promote.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { rootDir, templateDir } from "../lib/shared.mjs";

let workDir: string;
let clientDir: string;
let otherClientDir: string;
let libraryDir: string;

const baseSchemasDir = path.join(rootDir, "packages/sanity-schemas/src");
const read = (p: string) => readFileSync(p, "utf8");

function makeClient(name: string) {
  const dir = path.join(workDir, "clients", name);
  cpSync(templateDir, dir, {
    recursive: true,
    filter: (src: string) => !src.includes("node_modules") && !src.includes(".next"),
  });
  return dir;
}

/** An empty library with the real registry files' markers. */
function makeLibrary() {
  const dir = path.join(workDir, "modules");
  mkdirSync(path.join(dir, "src"), { recursive: true });
  const real = path.join(rootDir, "packages/modules");
  writeFileSync(path.join(dir, "package.json"), read(path.join(real, "package.json")));
  for (const [file, marker] of [
    ["schemas.ts", "modules"],
    ["renderers.tsx", "renderers"],
    ["fixtures.ts", "module-fixtures"],
  ]) {
    // strip any real entries so tests start from an empty library
    const pristine = read(path.join(real, "src", file))
      .split("\n")
      .filter((l) => !/^import \{ \w+ \} from "\.\/[\w-]+\//.test(l))
      .filter((l) => !/^\s+\w+(: \w+)?,$/.test(l))
      .join("\n");
    expect(pristine).toContain(`// @generated:${marker}`);
    writeFileSync(path.join(dir, "src", file), pristine);
  }
  return dir;
}

const gen = (dir: string, name: string) =>
  generate({ kind: "module", clientDir: dir, name, sharedDirs: [baseSchemasDir] });

const promote = (moduleName = "pricing-table") =>
  promoteModule({ clientDir, moduleName, libraryDir, otherClientDirs: [otherClientDir], baseSchemasDir });

beforeEach(() => {
  workDir = mkdtempSync(path.join(tmpdir(), "mb-promote-"));
  clientDir = makeClient("acme-co");
  otherClientDir = makeClient("other-co");
  libraryDir = makeLibrary();
  gen(clientDir, "pricing-table");
});

afterEach(() => rmSync(workDir, { recursive: true, force: true }));

describe("promoteModule", () => {
  it("moves the folder unchanged and swaps the registry entries", () => {
    const before = read(path.join(clientDir, "src/modules/pricing-table/PricingTable.tsx"));
    const result = promote();

    expect(existsSync(path.join(clientDir, "src/modules/pricing-table"))).toBe(false);
    expect(read(path.join(libraryDir, "src/pricing-table/PricingTable.tsx"))).toBe(before);
    expect(result.warnings).toEqual([]);

    for (const file of ["src/sanity/schemas.ts", "src/modules/renderers.tsx", "test/fixtures.ts"]) {
      expect(read(path.join(clientDir, file)), file).not.toMatch(/pricingTable/);
    }

    expect(read(path.join(libraryDir, "src/schemas.ts"))).toContain(
      'import { pricingTableModule } from "./pricing-table/schema";'
    );
    expect(read(path.join(libraryDir, "src/renderers.tsx"))).toContain("pricingTableModule: pricingTableRenderer,");
    expect(read(path.join(libraryDir, "src/fixtures.ts"))).toContain("pricingTableModule: pricingTableFixture,");
  });

  it("repoints the client's other imports of the module (e.g. preview pages)", () => {
    const page = path.join(clientDir, "src/preview/pages/specials.ts");
    mkdirSync(path.dirname(page), { recursive: true });
    writeFileSync(
      page,
      [
        'import { pricingTableFixture } from "@/modules/pricing-table/fixture";',
        'import type { PricingTableModule } from "../../modules/pricing-table/types";',
        'import { PricingTable } from "@/modules/pricing-table/PricingTable";',
        'import { other } from "@/modules/pricing-tables-old/fixture";',
        'import { siteConfig } from "@/site.config";',
        "",
      ].join("\n")
    );

    const result = promote();

    expect(read(page).split("\n").slice(0, 5)).toEqual([
      'import { pricingTableFixture } from "@meadowbrook/modules/pricing-table/fixture";',
      'import type { PricingTableModule } from "@meadowbrook/modules/pricing-table/types";',
      'import { PricingTable } from "@meadowbrook/modules/pricing-table/PricingTable";',
      'import { other } from "@/modules/pricing-tables-old/fixture";',
      'import { siteConfig } from "@/site.config";',
    ]);
    expect(result.rewritten).toEqual([expect.stringMatching(/src\/preview\/pages\/specials\.ts$/)]);
  });

  it("leaves the client's registries usable for the next module", () => {
    promote();
    gen(clientDir, "team-grid");
    expect(read(path.join(clientDir, "src/modules/renderers.tsx"))).toContain("teamGridModule: teamGridRenderer,");
  });

  it("refuses a module that isn't movable, and changes nothing", () => {
    const component = path.join(clientDir, "src/modules/pricing-table/PricingTable.tsx");
    writeFileSync(component, `import { siteConfig } from "@/site.config";\n${read(component)}`);
    const registry = read(path.join(clientDir, "src/modules/renderers.tsx"));

    expect(() => promote()).toThrow(/can't be moved as-is:\n {2}- PricingTable.tsx imports "@\/site.config"/);
    expect(existsSync(component)).toBe(true);
    expect(read(path.join(clientDir, "src/modules/renderers.tsx"))).toBe(registry);
    expect(existsSync(path.join(libraryDir, "src/pricing-table"))).toBe(false);
  });

  it("refuses a client-only module", () => {
    const schema = path.join(clientDir, "src/modules/pricing-table/schema.ts");
    writeFileSync(schema, `// @portability client-only: bespoke\n${read(schema)}`);
    expect(() => promote()).toThrow(/marked client-only \("bespoke"\)/);
  });

  it("refuses when another client defines the same module type", () => {
    gen(otherClientDir, "pricing-table");
    expect(() => promote()).toThrow(/clients\/other-co also defines "pricingTableModule"/);
  });

  it("refuses when the library already has that module", () => {
    mkdirSync(path.join(libraryDir, "src/pricing-table"));
    expect(() => promote()).toThrow(/already exists/);
  });

  it("explains how to proceed when a registry entry was edited by hand", () => {
    const file = path.join(clientDir, "src/modules/renderers.tsx");
    writeFileSync(file, read(file).replace("pricingTableModule: pricingTableRenderer,", "pricingTableModule: myRenderer,"));
    expect(() => promote()).toThrow(/was the registry edited by hand\?.*promote manually/s);
    expect(existsSync(path.join(clientDir, "src/modules/pricing-table"))).toBe(true);
  });

  it("adds npm packages the module needs to the library, at the client's version", () => {
    const renderer = path.join(clientDir, "src/modules/pricing-table/renderer.tsx");
    writeFileSync(renderer, `import { format } from "date-fns";\nvoid format;\n${read(renderer)}`);
    const pkgPath = path.join(clientDir, "package.json");
    const pkg = JSON.parse(read(pkgPath));
    pkg.dependencies["date-fns"] = "^3.6.0";
    writeFileSync(pkgPath, JSON.stringify(pkg));

    expect(promote().addedPackages).toEqual([["date-fns", "^3.6.0"]]);
    expect(JSON.parse(read(path.join(libraryDir, "package.json"))).dependencies["date-fns"]).toBe("^3.6.0");
  });
});
