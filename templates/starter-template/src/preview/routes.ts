import { sharedModuleFixtures } from "@meadowbrook/modules/fixtures";
import { sharedModuleRenderers } from "@meadowbrook/modules/renderers";
import { createModulePreviewRoutes } from "@meadowbrook/site-core/routes";

import { customRenderers } from "@/modules/renderers";

import { customModuleFixtures } from "../../test/fixtures";
import { previewPages } from "./pages";

// Synced from the template. Wires /module-preview to the same renderers the
// real page routes use, plus every module's fixture and this client's sample
// pages (src/preview/pages.ts).
export const { ModuleGalleryPage, PreviewSamplePage } = createModulePreviewRoutes({
  sharedRenderers: sharedModuleRenderers,
  customRenderers,
  sharedFixtures: sharedModuleFixtures,
  customFixtures: customModuleFixtures,
  previewPages,
});
