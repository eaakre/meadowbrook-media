import { describe, expect, it } from "vitest";

import { groupProblems, validateSchema } from "@sanity/schema/_internal";
import { defineField, defineType } from "sanity";

import {
  baseModuleTypeNames,
  createPageType,
  createSchemaTypes,
  schemaTypes,
} from "../src";

function schemaErrors(types: unknown[]) {
  const validated = validateSchema(types);
  return groupProblems(validated.getTypes())
    .flatMap((group) =>
      group.problems.map((problem) => ({
        path: group.path.map((seg) => ("name" in seg ? seg.name : seg.kind)).join("."),
        severity: problem.severity,
        message: problem.message,
      }))
    )
    .filter((problem) => problem.severity === "error");
}

describe("base schema", () => {
  it("compiles without errors", () => {
    expect(schemaErrors(schemaTypes)).toEqual([]);
  });

  it("has unique type names", () => {
    const names = schemaTypes.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("allows every base module on page.pageBuilder", () => {
    const page = schemaTypes.find((t) => t.name === "page") as {
      fields?: { name: string; of?: { type: string }[] }[];
    };
    const allowed = page.fields
      ?.find((f) => f.name === "pageBuilder")
      ?.of?.map((entry) => entry.type);
    expect(allowed).toEqual([...baseModuleTypeNames]);
  });

  it("registers every base module as a schema type", () => {
    const names = new Set(schemaTypes.map((t) => t.name));
    for (const moduleName of baseModuleTypeNames) {
      expect(names.has(moduleName), `${moduleName} must be registered`).toBe(true);
    }
  });
});

describe("client extension points", () => {
  const menuModule = defineType({
    name: "menuModule",
    title: "Menu",
    type: "object",
    fields: [
      defineField({ name: "heading", type: "string" }),
      defineField({
        name: "items",
        type: "array",
        of: [
          {
            type: "object",
            name: "menuItem",
            fields: [
              defineField({ name: "label", type: "string" }),
              defineField({ name: "price", type: "number" }),
            ],
          },
        ],
      }),
    ],
  });

  it("createPageType appends extra module types to the page builder", () => {
    const page = createPageType({ extraModuleTypeNames: ["menuModule"] }) as {
      fields?: { name: string; of?: { type: string }[] }[];
    };
    const allowed = page.fields
      ?.find((f) => f.name === "pageBuilder")
      ?.of?.map((entry) => entry.type);
    expect(allowed).toEqual([...baseModuleTypeNames, "menuModule"]);
  });

  it("an extended schema still compiles without errors", () => {
    const types = createSchemaTypes({
      extraTypes: [menuModule],
      extraModuleTypeNames: ["menuModule"],
    });
    expect(schemaErrors(types)).toEqual([]);
  });

  it("catches a page-builder module that was never registered", () => {
    const types = createSchemaTypes({ extraModuleTypeNames: ["menuModule"] });
    const errors = schemaErrors(types);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].message).toMatch(/menuModule/);
  });
});
