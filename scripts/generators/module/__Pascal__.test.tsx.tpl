import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createSchemaTypes } from "@meadowbrook/sanity-schemas";
import { PageBuilder } from "@meadowbrook/site-core";
import { validateModuleAgainstSchema } from "@meadowbrook/test-utils/schema-validation";

import { __Pascal__ } from "./__Pascal__";
import { __camel__Fixture as fixture } from "./fixture";
import { __camel__Renderer } from "./renderer";
import { __camel__Module } from "./schema";

// Only imports from this folder and @meadowbrook/* packages, so these tests
// keep working unchanged if the module is promoted to @meadowbrook/modules.

describe("__Pascal__ component", () => {
  it("renders the heading and body", () => {
    render(<__Pascal__ {...fixture} />);
    expect(screen.getByRole("heading", { name: fixture.heading })).toBeInTheDocument();
    expect(screen.getByText(fixture.body!)).toBeInTheDocument();
  });

  it("omits optional fields that are empty", () => {
    render(<__Pascal__ {...fixture} body={undefined} />);
    expect(screen.queryByText(fixture.body!)).not.toBeInTheDocument();
  });

  it("renders through the page builder", () => {
    render(<PageBuilder modules={[fixture]} renderers={{ __moduleType__: __camel__Renderer }} />);
    expect(screen.getByRole("heading", { name: fixture.heading })).toBeInTheDocument();
  });
});

describe("__moduleType__ schema", () => {
  const types = createSchemaTypes({
    extraTypes: [__camel__Module],
    extraModuleTypeNames: ["__moduleType__"],
  });

  it("accepts the fixture", async () => {
    expect(await validateModuleAgainstSchema(types, fixture)).toEqual([]);
  });

  it("requires a heading", async () => {
    const problems = await validateModuleAgainstSchema(types, { ...fixture, heading: undefined });
    expect(problems).toEqual([expect.objectContaining({ message: "Required" })]);
    expect(problems[0].path).toMatch(/heading$/);
  });
});
