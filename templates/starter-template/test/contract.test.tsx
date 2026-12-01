import { readFileSync } from "node:fs";

import { sharedModuleFixtures } from "@meadowbrook/modules/fixtures";
import { sharedModuleRenderers } from "@meadowbrook/modules/renderers";
import { describeClientContract } from "@meadowbrook/test-utils/contract";

import { customRenderers } from "@/modules/renderers";
import { previewPages } from "@/preview/pages";
import pkg from "../package.json";
import config from "../sanity.config";
import { customDocumentFixtures, customModuleFixtures } from "./fixtures";

// Synced from the template. Verifies this client's real Sanity schema compiles,
// every page-builder module is registered, renderable and has a fixture that
// passes schema validation, sample pages (src/preview/pages.ts) are valid, and
// globals.css defines every theme token with readable contrast.
describeClientContract({
  name: pkg.name,
  config,
  renderers: { ...sharedModuleRenderers, ...customRenderers },
  extraModuleFixtures: { ...sharedModuleFixtures, ...customModuleFixtures },
  extraDocumentFixtures: customDocumentFixtures,
  previewPages,
  globalsCss: readFileSync(`${import.meta.dirname}/../src/app/globals.css`, "utf8"),
});
