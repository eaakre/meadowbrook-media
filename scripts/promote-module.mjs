#!/usr/bin/env node
/**
 * Promote a client's module to the shared @meadowbrook/modules library so
 * every client gets it.
 *
 *   npm run promote-module -- <client> <module>
 *   npm run promote-module -- acme-co pricing-table
 */
import { readdirSync } from "node:fs";
import path from "node:path";

import { promoteModule } from "./lib/promote.mjs";
import { clientsDir } from "./lib/shared.mjs";

const [client, moduleName] = process.argv.slice(2);
if (!client || !moduleName) {
  console.error("Usage: npm run promote-module -- <client> <module>");
  console.error("See which modules are ready: npm run check-modules");
  process.exit(1);
}

const clientDir = path.join(clientsDir, client);
const otherClientDirs = readdirSync(clientsDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name !== client)
  .map((e) => path.join(clientsDir, e.name));

try {
  const result = promoteModule({ clientDir, moduleName, otherClientDirs });
  const { tokens: t } = result;

  console.log(`Promoted "${t.Title}" (${t.moduleType}) to the shared module library.\n`);
  console.log(`  moved    ${result.from} -> ${result.to}`);
  for (const file of result.updated) console.log(`  updated  ${file}`);
  for (const file of result.rewritten) console.log(`  imports  ${file} (now from @meadowbrook/modules/${t.kebab})`);
  for (const [dep, version] of result.addedPackages) {
    console.log(`  added    ${dep}@${version} to @meadowbrook/modules (run npm install)`);
  }

  if (result.warnings.length) {
    console.log("\nIt moved, but isn't fully generic yet — worth fixing now that every client gets it:");
    for (const w of result.warnings) console.log(`  - ${w}`);
  }

  console.log(`
What this means:
  - Every client's studio now offers "${t.Title}" as a page section (after their next deploy).
  - ${client}'s existing Sanity content keeps working: the _type "${t.moduleType}" and its fields are unchanged.
  - A client can restyle it without forking: add "${t.moduleType}" to its src/modules/renderers.tsx.

Next steps:
  1. npm test          # runs the module's tests in the library, plus every client's contract
  2. npm run check-template-sync   # clients need the shared-library wiring (npm run sync-clients)
  3. Commit. git will show the folder as a rename, so its history is kept.`);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
