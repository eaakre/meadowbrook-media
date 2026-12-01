import { cpSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

// @ts-expect-error -- plain .mjs module without type declarations
import { generate } from "../lib/generate.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { checkModulePortability, clientNamesFor } from "../lib/module-portability.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { templateDir } from "../lib/shared.mjs";

let clientDir: string;
let moduleDir: string;

const baseOnly = [path.join(templateDir, "../../packages/sanity-schemas/src")];
const file = (name: string) => path.join(moduleDir, name);
const edit = (name: string, fn: (s: string) => string) =>
  writeFileSync(file(name), fn(readFileSync(file(name), "utf8")));
const check = () => checkModulePortability({ moduleDir, clientNames: clientNamesFor(clientDir) });

beforeEach(() => {
  clientDir = path.join(mkdtempSync(path.join(tmpdir(), "mb-portability-")), "acme-co");
  cpSync(templateDir, clientDir, {
    recursive: true,
    filter: (src: string) => !src.includes("node_modules") && !src.includes(".next"),
  });
  writeFileSync(path.join(clientDir, "src/site.config.ts"), 'export const siteConfig = { name: "Acme Co" } as const;\n');
  generate({ kind: "module", clientDir, name: "pricing-table", sharedDirs: baseOnly });
  moduleDir = path.join(clientDir, "src/modules/pricing-table");
});

afterEach(() => rmSync(path.dirname(clientDir), { recursive: true, force: true }));

it("a freshly generated module is fully portable", () => {
  expect(check()).toMatchObject({ moduleType: "pricingTableModule", clientOnly: null, errors: [], warnings: [] });
});

describe("errors: things that stop the folder from moving", () => {
  it("client path-alias imports", () => {
    edit("PricingTable.tsx", (s) => `import { siteConfig } from "@/site.config";\n${s}`);
    expect(check().errors).toEqual([expect.stringContaining('imports "@/site.config"')]);
  });

  it("relative imports that leave the folder", () => {
    edit("renderer.tsx", (s) => `import { x } from "../shared-helpers";\n${s}`);
    expect(check().errors).toEqual([expect.stringContaining("from outside the module folder")]);
  });

  it("missing module files", () => {
    unlinkSync(file("renderer.tsx"));
    expect(check().errors).toEqual(["missing renderer.tsx"]);
  });

  it("a schema name that doesn't match the folder", () => {
    edit("schema.ts", (s) => s.replace('name: "pricingTableModule"', 'name: "pricesModule"'));
    expect(check().errors).toEqual([expect.stringContaining('defines "pricesModule"')]);
  });
});

describe("warnings: things other clients would inherit", () => {
  it("hardcoded Tailwind palette colors and hex values", () => {
    edit("PricingTable.tsx", (s) =>
      s.replace('className="text-3xl', 'style={{ color: "#ff0000" }} className="text-red-600 bg-white text-3xl')
    );
    const [warning] = check().warnings;
    expect(warning).toMatch(/hardcodes colors \(.*text-red-600.*bg-white/);
    expect(warning).toContain('"#ff0000"');
  });

  it("theme tokens are fine", () => {
    edit("PricingTable.tsx", (s) => s.replace('className="text-3xl', 'className="text-accent bg-primary/10 text-3xl'));
    expect(check().warnings).toEqual([]);
  });

  it("hardcoded copy, including text mixed with expressions", () => {
    edit("PricingTable.tsx", (s) =>
      s.replace("{heading}</h2>", "{heading}</h2>\n        <p>Call us today at {body}</p>")
    );
    expect(check().warnings).toEqual([expect.stringContaining('hardcodes text ("Call us today at")')]);
  });

  it("mentions of the client", () => {
    edit("fixture.ts", (s) => s.replace("Sample Pricing Table heading", "Acme Co pricing"));
    expect(check().warnings).toEqual([expect.stringContaining('mentions the client ("Acme Co")')]);
  });

  it("Sanity imports in the presentational component", () => {
    edit("PricingTable.tsx", (s) => `import { urlFor } from "@meadowbrook/site-core";\nvoid urlFor;\n${s}`);
    expect(check().warnings).toEqual([expect.stringContaining("keep the component presentational")]);
  });

  it("npm packages the library doesn't have", () => {
    edit("renderer.tsx", (s) => `import { format } from "date-fns";\nvoid format;\n${s}`);
    const report = check();
    expect(report.warnings).toEqual([expect.stringContaining('"date-fns"')]);
    expect(report.extraPackages).toEqual(["date-fns"]);
  });

  it("missing tests", () => {
    unlinkSync(file("PricingTable.test.tsx"));
    expect(check().warnings).toEqual([expect.stringContaining("no PricingTable.test.tsx")]);
  });
});

it("a module can opt out as deliberately client-only", () => {
  edit("schema.ts", (s) => `// @portability client-only: talks to Acme's booking API\n${s}`);
  edit("PricingTable.tsx", (s) => `import { siteConfig } from "@/site.config";\n${s}`);
  expect(check()).toMatchObject({ clientOnly: "talks to Acme's booking API", errors: [], warnings: [] });
});
