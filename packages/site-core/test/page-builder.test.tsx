import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { baseModuleTypeNames } from "@meadowbrook/sanity-schemas";
import { allPageModuleFixtures, pageModuleFixtures } from "@meadowbrook/test-utils/fixtures";

import { PageBuilder, moduleRenderer } from "../src";

describe("PageBuilder", () => {
  it("renders nothing for an empty module list", () => {
    const { container } = render(<PageBuilder modules={[]} />);
    expect(container.innerHTML).toBe("");
  });

  // The schema <-> renderer contract: every module type the base schema
  // ships must produce markup. If someone adds a module to sanity-schemas
  // without teaching PageBuilder about it, the typed fixtures record fails
  // to compile; if a renderer regresses to empty output, this fails.
  it.each([...baseModuleTypeNames])("renders %s", (moduleName) => {
    const module = pageModuleFixtures[moduleName];
    const { container } = render(<PageBuilder modules={[module]} />);
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it("renders a full page of every module in order", () => {
    const { container } = render(<PageBuilder modules={allPageModuleFixtures} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Fixture hero heading");
    expect(text).toContain("Fixture CTA heading");
    expect(text).toContain("First question?");
    expect(text).toContain("Great work!");
    expect(text).toContain("Fixture card grid heading");
    expect(text).toContain("Fixture rich text paragraph.");
  });

  it("skips unknown module types without crashing", () => {
    const { container } = render(
      <PageBuilder
        modules={[{ _type: "somethingNew", _key: "x" }, pageModuleFixtures.ctaModule]}
      />
    );
    expect(container.textContent).toContain("Fixture CTA heading");
  });

  it("uses a custom renderer for client-specific modules", () => {
    type MenuModule = { _type: "menuModule"; _key: string; heading: string };
    const menuModule: MenuModule = { _type: "menuModule", _key: "m", heading: "Dinner menu" };

    const { container } = render(
      <PageBuilder
        modules={[menuModule]}
        renderers={{
          menuModule: moduleRenderer<MenuModule>(({ heading }) => <section>custom: {heading}</section>),
        }}
      />
    );
    expect(container.textContent).toBe("custom: Dinner menu");
  });

  it("lets a custom renderer override a base module", () => {
    const { container } = render(
      <PageBuilder
        modules={[pageModuleFixtures.ctaModule]}
        renderers={{ ctaModule: () => <div>overridden</div> }}
      />
    );
    expect(container.textContent).toBe("overridden");
  });
});
