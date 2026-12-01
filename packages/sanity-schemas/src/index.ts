import type { SchemaTypeDefinition } from "sanity";

import { link } from "./objects/link";
import { seo } from "./objects/seo";

import { createPageType, type CreatePageTypeOptions } from "./documents/page";
import { post } from "./documents/post";

import { cardGridModule } from "./modules/cardGridModule";
import { ctaModule } from "./modules/ctaModule";
import { faqModule } from "./modules/faqModule";
import { heroModule } from "./modules/heroModule";
import { logoCloudModule } from "./modules/logoCloudModule";
import { richTextModule } from "./modules/richTextModule";
import { testimonialsModule } from "./modules/testimonialsModule";

export { baseModuleTypeNames, createPageType, page } from "./documents/page";
export type { BaseModuleTypeName, CreatePageTypeOptions } from "./documents/page";
export { post } from "./documents/post";
export { link } from "./objects/link";
export { seo } from "./objects/seo";
export { cardGridModule } from "./modules/cardGridModule";
export { ctaModule } from "./modules/ctaModule";
export { faqModule } from "./modules/faqModule";
export { heroModule } from "./modules/heroModule";
export { logoCloudModule } from "./modules/logoCloudModule";
export { richTextModule } from "./modules/richTextModule";
export { testimonialsModule } from "./modules/testimonialsModule";

export const baseModuleTypes: SchemaTypeDefinition[] = [
  heroModule,
  ctaModule,
  faqModule,
  testimonialsModule,
  logoCloudModule,
  cardGridModule,
  richTextModule,
];

export const baseObjectTypes: SchemaTypeDefinition[] = [seo, link];

export interface CreateSchemaTypesOptions extends CreatePageTypeOptions {
  /**
   * Extra client-specific schema types (documents, objects, modules).
   * Module types that should appear in the page builder must also be
   * listed in `extraModuleTypeNames`.
   */
  extraTypes?: SchemaTypeDefinition[];
}

/**
 * Build the full schema type list for a client studio.
 *
 *   const schema = { types: createSchemaTypes() };                    // stock
 *   const schema = { types: createSchemaTypes({                      // extended
 *     extraTypes: [menuModule, teamMember],
 *     extraModuleTypeNames: ["menuModule"],
 *   }) };
 */
export function createSchemaTypes({
  extraTypes = [],
  extraModuleTypeNames = [],
}: CreateSchemaTypesOptions = {}): SchemaTypeDefinition[] {
  return [
    // documents
    createPageType({ extraModuleTypeNames }),
    post,

    // reusable objects
    ...baseObjectTypes,

    // page builder modules
    ...baseModuleTypes,

    // client-specific additions
    ...extraTypes,
  ];
}

/** The stock schema types (what the starter template ships with). */
export const schemaTypes: SchemaTypeDefinition[] = createSchemaTypes();
