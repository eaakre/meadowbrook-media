import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { validateSchema, groupProblems } from "@sanity/schema/_internal";
import type { SchemaTypeDefinition } from "sanity";

import { baseModuleTypeNames } from "@meadowbrook/sanity-schemas";
import { PageBuilder, type ModuleRenderers, type UnknownPageModule } from "@meadowbrook/site-core";

import { requiredThemeTokens } from "@meadowbrook/site-core/tailwind-preset";
import { checkThemeContrast, parseRootTokens } from "@meadowbrook/site-core/themes";

import { allPageModuleFixtures, pageModuleFixtures } from "./fixtures";
import {
  validateDocumentAgainstSchema,
  validateModuleAgainstSchema,
} from "./schemaValidation";

type AnyType = { name?: string; type?: string; fields?: AnyField[] };
type AnyField = { name?: string; type?: string; of?: { type?: string }[] };

export interface ClientContractOptions {
  /** Workspace name, for test output. */
  name: string;
  /** The client's sanity.config.ts default export. */
  config: {
    basePath?: string;
    projectId?: string;
    dataset?: string;
    schema?: { types?: unknown };
  };
  /** The client's custom page-builder renderers, if any. */
  renderers?: ModuleRenderers;
  /** Sample content for each custom module type, keyed by _type. */
  extraModuleFixtures?: Record<string, UnknownPageModule>;
  /** Sample documents for custom document types; each must pass schema validation. */
  extraDocumentFixtures?: (Record<string, unknown> & { _type: string })[];
  /** Contents of the client's src/app/globals.css, to check theme tokens. */
  globalsCss?: string;
  /** Hand-written sample pages (src/preview/pages.ts); each module must be valid and renderable. */
  previewPages?: { slug: string; title: string; modules: { _type: string; _key: string }[] }[];
}

/** The schema types from a client's sanity.config default export. */
export function getSchemaTypes(config: ClientContractOptions["config"]): SchemaTypeDefinition[] {
  return schemaTypesOf(config) as unknown as SchemaTypeDefinition[];
}

function schemaTypesOf(config: ClientContractOptions["config"]): AnyType[] {
  const types = config.schema?.types;
  if (!Array.isArray(types)) {
    throw new Error(
      "Expected sanity config schema.types to be an array (use createStudioConfig from @meadowbrook/site-core/studio)."
    );
  }
  return types as AnyType[];
}

/**
 * Contract tests every client (and the starter template) runs against its
 * own sanity.config + PageBuilder wiring. Guards the seams that break when
 * shared packages and a client drift apart:
 *
 *   1. the client's full Sanity schema still compiles with zero problems
 *   2. every module allowed on page.pageBuilder is a registered schema type
 *   3. every module allowed on page.pageBuilder has a renderer
 *      (base renderer in site-core, or a custom one the client passed)
 *   4. a page built from sample content for every module renders
 */
export function describeClientContract({
  name,
  config,
  renderers,
  extraModuleFixtures = {},
  extraDocumentFixtures = [],
  globalsCss,
  previewPages = [],
}: ClientContractOptions) {
  describe(`client contract: ${name}`, () => {
    const types = schemaTypesOf(config);
    const typeNames = types.map((t) => t.name).filter(Boolean) as string[];
    const pageType = types.find((t) => t.name === "page");
    const pageBuilderField = pageType?.fields?.find((f) => f.name === "pageBuilder");
    const allowedModuleNames = (pageBuilderField?.of ?? [])
      .map((entry) => entry.type)
      .filter(Boolean) as string[];

    it("studio config has the expected shape", () => {
      expect(config.basePath).toBe("/studio");
      expect(config.projectId).toBeTruthy();
      expect(config.dataset).toBeTruthy();
      expect(pageType, 'schema must include the "page" document type').toBeTruthy();
      expect(allowedModuleNames.length).toBeGreaterThan(0);
    });

    it("schema type names are unique", () => {
      const seen = new Set<string>();
      const duplicates = typeNames.filter((n) => (seen.has(n) ? true : (seen.add(n), false)));
      expect(duplicates).toEqual([]);
    });

    it("sanity schema compiles without problems", () => {
      const validated = validateSchema(types);
      const problems = groupProblems(validated.getTypes())
        .flatMap((group) =>
          group.problems.map((problem) => ({
            path: group.path.map((seg: { name?: string; kind?: string }) => seg.name ?? seg.kind).join("."),
            severity: problem.severity,
            message: problem.message,
          }))
        )
        .filter((problem) => problem.severity === "error");
      expect(problems).toEqual([]);
    });

    it("every page-builder module type is a registered schema type", () => {
      const unregistered = allowedModuleNames.filter((n) => !typeNames.includes(n));
      expect(unregistered).toEqual([]);
    });

    it("every page-builder module type has a renderer and sample content", () => {
      const baseNames = new Set<string>(baseModuleTypeNames);
      for (const moduleName of allowedModuleNames) {
        if (baseNames.has(moduleName)) continue; // rendered by site-core
        expect(
          renderers?.[moduleName],
          `custom module "${moduleName}" needs a renderer passed to createPageRoutes/PageBuilder`
        ).toBeTypeOf("function");
        expect(
          extraModuleFixtures[moduleName],
          `custom module "${moduleName}" needs a fixture in extraModuleFixtures so the contract test can render it`
        ).toBeTruthy();
      }
    });

    it("renders a page containing every allowed module", () => {
      const modules = allowedModuleNames.map(
        (moduleName) =>
          pageModuleFixtures[moduleName as keyof typeof pageModuleFixtures] ??
          extraModuleFixtures[moduleName]
      );

      const { container } = render(<PageBuilder modules={modules} renderers={renderers} />);
      expect(container.innerHTML.length).toBeGreaterThan(0);

      // Spot-check a couple of base modules actually produced their content.
      if (allowedModuleNames.includes("heroModule")) {
        expect(container.textContent).toContain("Fixture hero heading");
      }
      if (allowedModuleNames.includes("faqModule")) {
        expect(container.textContent).toContain("First question?");
      }
    });

    // Fixtures only prove something if they look like real content. This runs
    // Sanity's own validation rules (required fields, etc.) plus an
    // unknown-field check, so a renamed schema field or a typo'd fixture
    // fails here instead of silently passing the render tests above.
    it.each(allowedModuleNames.map((n) => [n] as const))(
      "fixture for %s satisfies the schema",
      async (moduleName) => {
        const fixture =
          pageModuleFixtures[moduleName as keyof typeof pageModuleFixtures] ??
          extraModuleFixtures[moduleName];
        if (!fixture) return; // reported by the renderer/fixture test above
        const problems = await validateModuleAgainstSchema(
          types as unknown as SchemaTypeDefinition[],
          fixture as unknown as UnknownPageModule
        );
        expect(problems).toEqual([]);
      }
    );

    if (extraDocumentFixtures.length > 0) {
      it.each(extraDocumentFixtures.map((d) => [d._type, d] as const))(
        "document fixture %s satisfies the schema",
        async (_type, document) => {
          const problems = await validateDocumentAgainstSchema(
            types as unknown as SchemaTypeDefinition[],
            document
          );
          expect(problems).toEqual([]);
        }
      );
    }

    if (previewPages.length > 0) {
      it("preview page slugs are unique kebab-case", () => {
        const slugs = previewPages.map((p) => p.slug);
        expect(slugs.filter((s) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))).toEqual([]);
        expect(new Set(slugs).size).toBe(slugs.length);
      });

      // Sample content is only useful if editors could actually produce it.
      describe.each(previewPages.map((p) => [p.slug, p] as const))("preview page %s", (_slug, page) => {
        it("uses only modules this client's page builder allows, each with a renderer", () => {
          const baseNames = new Set<string>(baseModuleTypeNames);
          const problems = page.modules.flatMap((m) => [
            ...(allowedModuleNames.includes(m._type) ? [] : [`${m._type}: not allowed on page.pageBuilder`]),
            ...(baseNames.has(m._type) || renderers?.[m._type] ? [] : [`${m._type}: no renderer`]),
          ]);
          expect(problems).toEqual([]);
        });

        it("has unique _keys", () => {
          const keys = page.modules.map((m) => m._key);
          expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
        });

        it("content satisfies the schema", async () => {
          const problems = await validateDocumentAgainstSchema(types as unknown as SchemaTypeDefinition[], {
            _type: "page",
            title: page.title,
            slug: { _type: "slug", current: page.slug },
            pageBuilder: page.modules,
          });
          expect(problems).toEqual([]);
        });

        it("renders", () => {
          const { container } = render(
            <PageBuilder modules={page.modules as UnknownPageModule[]} renderers={renderers} />
          );
          expect(container.innerHTML.length).toBeGreaterThan(0);
        });
      });
    }

    if (globalsCss !== undefined) {
      const tokens = parseRootTokens(globalsCss);

      it("globals.css defines every theme token the shared preset uses", () => {
        const missing = requiredThemeTokens.filter((token) => !(token.replace(/^--/, "") in tokens));
        expect(missing, "add these CSS variables to :root in src/app/globals.css").toEqual([]);
      });

      // Fine-tuning colors is expected; this makes sure the result stays readable
      // (WCAG AA: 4.5:1 for text, 3:1 for UI shapes) for the pairs ui-core renders.
      it("globals.css theme colors meet WCAG AA contrast", () => {
        const failures = checkThemeContrast(tokens).map(
          (f) => `${f.label}: --${f.foreground} on --${f.background} is ${f.ratio}:1 (needs ${f.minimum}:1)`
        );
        expect(failures, "adjust these colors in src/app/globals.css").toEqual([]);
      });
    }

    it.each(allPageModuleFixtures.map((m) => [m._type, m] as const))(
      "renders base module %s on its own",
      (_type, module) => {
        const { container } = render(<PageBuilder modules={[module]} />);
        expect(container.innerHTML.length).toBeGreaterThan(0);
      }
    );
  });
}
