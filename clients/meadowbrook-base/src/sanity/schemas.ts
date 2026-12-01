import type { SchemaTypeDefinition } from "sanity";

// Client-specific Sanity schema types. The base types (page, post, seo, link,
// and the stock page-builder modules) come from @meadowbrook/sanity-schemas.
//
// Scaffold new entries with:
//   npm run generate -- module <client> <name>     (page-builder module)
//   npm run generate -- document <client> <name>   (document type)
// The generator inserts lines at the @generated markers — keep them in place.

// @generated:imports

/** Extra page-builder modules (also added to page.pageBuilder). */
export const customModuleSchemas: SchemaTypeDefinition[] = [
  // @generated:modules
];

/** Extra document/object types (not page-builder modules). */
export const customSchemaTypes: SchemaTypeDefinition[] = [
  // @generated:types
];
