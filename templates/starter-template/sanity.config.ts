"use client";

import { sharedModuleSchemas } from "@meadowbrook/modules/schemas";
import { createStudioConfig } from "@meadowbrook/site-core/studio";

import { customModuleSchemas, customSchemaTypes } from "./src/sanity/schemas";
import { siteConfig } from "./src/site.config";

// Synced from the template — customize via src/sanity/schemas.ts and
// src/site.config.ts, not here.
const pageBuilderModules = [...sharedModuleSchemas, ...customModuleSchemas];

export default createStudioConfig({
  title: siteConfig.name,
  extraTypes: [...customSchemaTypes, ...pageBuilderModules],
  extraModuleTypeNames: pageBuilderModules.map((type) => type.name),
});
