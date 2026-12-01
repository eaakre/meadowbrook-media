import { describe, expect, it } from "vitest";

import { getSchemaTypes } from "@meadowbrook/test-utils/contract";
import { validateDocumentAgainstSchema } from "@meadowbrook/test-utils/schema-validation";

import config from "../../../sanity.config";
import { __camel__Fixture as fixture } from "./__kebab__.fixture";

describe("__camel__ schema", () => {
  const types = getSchemaTypes(config);

  it("accepts the fixture", async () => {
    expect(await validateDocumentAgainstSchema(types, fixture)).toEqual([]);
  });

  it("requires a title", async () => {
    const problems = await validateDocumentAgainstSchema(types, { ...fixture, title: undefined });
    expect(problems).toContainEqual({ path: "title", message: "Required" });
  });

  it("flags fields the schema doesn't define", async () => {
    const problems = await validateDocumentAgainstSchema(types, { ...fixture, notAField: "x" });
    expect(problems).toContainEqual(expect.objectContaining({ path: "notAField" }));
  });
});
