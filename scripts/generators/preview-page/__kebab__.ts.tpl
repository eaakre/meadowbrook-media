import { definePreviewPage, pageModuleFixtures } from "@meadowbrook/site-core/preview";

// Sample content for /module-preview/__kebab__ — no Sanity needed. Spread a
// fixture and override fields to try real copy, long text, empty states, or a
// client module (import its fixture from "@/modules/<name>/fixture").
export const __camel__PreviewPage = definePreviewPage({
  slug: "__kebab__",
  title: "__Title__",
  description: "What this sample page is for, e.g. long copy or empty states.",
  modules: [
    { ...pageModuleFixtures.heroModule, _key: "hero", layout: "centered", heading: "__Title__" },
    { ...pageModuleFixtures.richTextModule, _key: "body" },
  ],
});
