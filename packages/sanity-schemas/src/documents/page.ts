import { defineField, defineType } from "sanity";

/**
 * Page-builder modules every site starts with. This is the single source of
 * truth — `createPageType` (studio), `PageBuilder` in @meadowbrook/site-core
 * (rendering) and the contract tests all derive from this list.
 */
export const baseModuleTypeNames = [
  "heroModule",
  "ctaModule",
  "faqModule",
  "testimonialsModule",
  "logoCloudModule",
  "cardGridModule",
  "richTextModule",
] as const;

export type BaseModuleTypeName = (typeof baseModuleTypeNames)[number];

export interface CreatePageTypeOptions {
  /**
   * Names of extra client-specific module types to allow in the
   * page builder, e.g. ["menuModule"]. Register the matching schema
   * types via `createSchemaTypes({ extraTypes })`.
   */
  extraModuleTypeNames?: string[];
}

export function createPageType({ extraModuleTypeNames = [] }: CreatePageTypeOptions = {}) {
  const moduleTypes = [...baseModuleTypeNames, ...extraModuleTypeNames].map((type) => ({
    type,
  }));

  return defineType({
    name: "page",
    title: "Page",
    type: "document",
    fields: [
      defineField({ name: "title", type: "string", validation: (r) => r.required() }),
      defineField({
        name: "slug",
        type: "slug",
        options: { source: "title" },
        validation: (r) => r.required(),
        description: 'Use "index" for the homepage.',
      }),
      defineField({
        name: "pageBuilder",
        title: "Sections",
        type: "array",
        of: moduleTypes,
      }),
      defineField({ name: "seo", type: "seo" }),
    ],
    preview: {
      select: { title: "title", slug: "slug.current" },
      prepare: ({ title, slug }) => ({ title, subtitle: slug ? `/${slug}` : undefined }),
    },
  });
}

/** The default page type (no client-specific modules). */
export const page = createPageType();
