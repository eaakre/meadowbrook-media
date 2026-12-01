import { visionTool } from "@sanity/vision";
import { defineConfig, type PluginOptions, type SchemaTypeDefinition } from "sanity";
import { structureTool } from "sanity/structure";

import {
  createSchemaTypes,
  type CreateSchemaTypesOptions,
} from "@meadowbrook/sanity-schemas";

import { apiVersion, dataset, projectId } from "../sanity/env";

export interface CreateStudioConfigOptions extends CreateSchemaTypesOptions {
  /** Additional studio plugins (structureTool + visionTool are always included). */
  extraPlugins?: PluginOptions[];
  /** Studio title shown in the Sanity UI. */
  title?: string;
}

/**
 * Build a client's embedded-studio config. The default is a complete,
 * working studio; clients only pass options to extend it:
 *
 *   // sanity.config.ts
 *   export default createStudioConfig({ title: "Acme Co" });
 */
export function createStudioConfig({
  extraTypes,
  extraModuleTypeNames,
  extraPlugins = [],
  title,
}: CreateStudioConfigOptions = {}) {
  const types: SchemaTypeDefinition[] = createSchemaTypes({
    extraTypes,
    extraModuleTypeNames,
  });

  return defineConfig({
    basePath: "/studio",
    title,
    projectId,
    dataset,
    schema: { types },
    plugins: [structureTool(), visionTool({ defaultApiVersion: apiVersion }), ...extraPlugins],
  });
}
