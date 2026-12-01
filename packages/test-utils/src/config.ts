import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig, type ViteUserConfig } from "vitest/config";

export interface CreateVitestConfigOptions {
  /** Project name shown in vitest output (usually the workspace name). */
  name: string;
  /** Test environment; defaults to jsdom (React components). Use "node" for scripts. */
  environment?: "jsdom" | "node";
}

/**
 * Shared vitest config for every workspace. A client's vitest.config.ts is:
 *
 *   import { createVitestConfig } from "@meadowbrook/test-utils/config";
 *   export default createVitestConfig({ name: "acme-co" });
 */
export function createVitestConfig({
  name,
  environment = "jsdom",
}: CreateVitestConfigOptions): ViteUserConfig {
  return defineConfig({
    // tsconfigPaths: honor each workspace's tsconfig "paths" (the `@/*` alias in clients)
    plugins: [react(), tsconfigPaths()],
    test: {
      name,
      environment,
      globals: true,
      setupFiles: ["@meadowbrook/test-utils/setup"],
      // site-core's sanity client asserts these at import time.
      env: {
        NEXT_PUBLIC_SANITY_PROJECT_ID: "test-project",
        NEXT_PUBLIC_SANITY_DATASET: "test",
        NEXT_PUBLIC_SITE_URL: "https://example.com",
      },
    },
  });
}
