#!/usr/bin/env node
/**
 * Scaffold client-specific code, pre-wired into the client's registries and
 * covered by tests from the first run.
 *
 *   npm run generate -- <kind> <client> <name>
 *
 *   npm run generate -- module    acme-co pricing-table
 *   npm run generate -- component acme-co team-card
 *   npm run generate -- document  acme-co team-member
 *   npm run generate -- preview-page acme-co long-content
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { generate, kinds } from "./lib/generate.mjs";
import { clientsDir } from "./lib/shared.mjs";

const [kind, client, name] = process.argv.slice(2);

function usage() {
  console.log("Usage: npm run generate -- <kind> <client> <name>\n");
  console.log("Kinds:");
  for (const [key, spec] of Object.entries(kinds)) {
    console.log(`  ${key.padEnd(13)} ${spec.description}`);
  }
  console.log("\nNames are kebab-case, e.g. pricing-table.");
}

if (!kind || kind === "--help" || kind === "-h" || !client || !name) {
  usage();
  process.exit(kind === "--help" || kind === "-h" ? 0 : 1);
}

const clientDir = path.join(clientsDir, client);
if (!existsSync(clientDir)) {
  console.error(`clients/${client} doesn't exist. Create it first: npm run new-client -- ${client}`);
  process.exit(1);
}

try {
  const { created, updated, tokens } = generate({ kind, clientDir, name });

  console.log(`Generated ${kind} "${tokens.Pascal}" in clients/${client}:\n`);
  for (const file of created) console.log(`  created  ${file}`);
  for (const file of updated) console.log(`  updated  ${file}`);

  console.log("\nNext steps:");
  if (kind === "module") {
    console.log(`  - Add fields in src/modules/${tokens.kebab}/schema.ts, mirror them in the`);
    console.log(`    ${tokens.Pascal}Data type and fixture, then build out the component.`);
    console.log(`  - It's already in the page builder: add a "${tokens.Title}" section in /studio,`);
    console.log(`    or see it with sample content at /module-preview?module=${tokens.moduleType}`);
  } else if (kind === "document") {
    console.log(`  - Add fields in src/sanity/documents/${tokens.kebab}.ts and mirror them in the fixture.`);
    console.log(`  - It's already in the studio; query it with GROQ: *[_type == "${tokens.camel}"]`);
  } else if (kind === "preview-page") {
    console.log(`  - Edit src/preview/pages/${tokens.kebab}.ts, then open`);
    console.log(`    http://localhost:3000/module-preview/${tokens.kebab}  (npm run dev --workspace=${client})`);
  } else {
    console.log(`  - Build out src/components/${tokens.Pascal}.tsx and extend its test.`);
  }
  if (kind !== "preview-page") console.log(`  - Run its tests: npx vitest --configLoader runner --project ${client}`);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
