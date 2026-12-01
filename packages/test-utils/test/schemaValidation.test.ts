import { describe, expect, it } from "vitest";

import { schemaTypes } from "@meadowbrook/sanity-schemas";

import { pageModuleFixtures } from "../src/fixtures";
import {
  validateDocumentAgainstSchema,
  validateModuleAgainstSchema,
} from "../src/schemaValidation";

const validPage = {
  _type: "page",
  title: "About",
  slug: { _type: "slug", current: "about" },
};

describe("validateDocumentAgainstSchema", () => {
  it("returns no problems for a valid document", async () => {
    expect(await validateDocumentAgainstSchema(schemaTypes, validPage)).toEqual([]);
  });

  it("reports missing required fields using Sanity's own rules", async () => {
    const problems = await validateDocumentAgainstSchema(schemaTypes, { ...validPage, title: undefined });
    expect(problems).toEqual([{ path: "title", message: "Required" }]);
  });

  it("reports fields the schema doesn't define", async () => {
    const problems = await validateDocumentAgainstSchema(schemaTypes, { ...validPage, subtitle: "x" });
    expect(problems).toEqual([
      { path: "subtitle", message: 'Unknown field "subtitle" — not defined on type "page"' },
    ]);
  });

  it("reports unknown fields inside nested objects", async () => {
    const problems = await validateDocumentAgainstSchema(schemaTypes, {
      ...validPage,
      seo: { metaTitle: "ok", metaTitel: "typo" },
    });
    expect(problems).toEqual([
      expect.objectContaining({ path: "seo.metaTitel" }),
    ]);
  });

  it("reports an unknown document type", async () => {
    const problems = await validateDocumentAgainstSchema(schemaTypes, { _type: "nope" });
    expect(problems).toEqual([{ path: "", message: 'Unknown document type "nope"' }]);
  });
});

describe("validateModuleAgainstSchema", () => {
  it.each(Object.entries(pageModuleFixtures))("accepts the %s base fixture", async (_name, fixture) => {
    expect(await validateModuleAgainstSchema(schemaTypes, fixture)).toEqual([]);
  });

  it("reports missing required fields inside a module", async () => {
    const problems = await validateModuleAgainstSchema(schemaTypes, {
      _type: "ctaModule",
      _key: "a",
      heading: "Hi",
      cta: { label: "Go" },
    });
    expect(problems).toEqual([{ path: 'pageBuilder[_key=="a"].cta.href', message: "Required" }]);
  });

  it("reports a module type the page builder doesn't allow", async () => {
    const problems = await validateModuleAgainstSchema(schemaTypes, { _type: "bogusModule", _key: "b" });
    expect(problems).toEqual([
      expect.objectContaining({
        path: 'pageBuilder[_key=="b"]',
        message: expect.stringContaining('"bogusModule" is not allowed'),
      }),
    ]);
  });
});
