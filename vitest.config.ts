import { defineConfig } from "vitest/config";

// Every workspace with a vitest.config.ts is picked up as a project,
// so `npm test` at the root runs ui-core, site-core, sanity-schemas,
// the starter template and every client in one go.
export default defineConfig({
  test: {
    projects: [
      "packages/*/vitest.config.ts",
      "scripts/vitest.config.ts",
      "templates/*/vitest.config.ts",
      "clients/*/vitest.config.ts",
    ],
  },
});
