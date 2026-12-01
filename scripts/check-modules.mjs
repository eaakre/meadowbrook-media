#!/usr/bin/env node
/**
 * Portability report for client-specific modules: which could be promoted to
 * every client as-is, and what would need to change first.
 *
 *   npm run check-modules                      # every module in every client
 *   npm run check-modules -- acme-co           # one client
 *   npm run check-modules -- acme-co menu      # one module
 *   npm run check-modules -- --strict          # warnings fail too
 *
 * Exits 1 on errors (structure that would stop a module from moving), which
 * CI enforces, so modules stay promotable from day one. Warnings (genericness)
 * are reported but don't fail unless --strict.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { checkModulePortability, clientNamesFor } from "./lib/module-portability.mjs";
import { clientsDir } from "./lib/shared.mjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: { strict: { type: "boolean", default: false } },
});
const [onlyClient, onlyModule] = positionals;

const clients = readdirSync(clientsDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && (!onlyClient || e.name === onlyClient))
  .map((e) => e.name);

if (onlyClient && clients.length === 0) {
  console.error(`clients/${onlyClient} doesn't exist.`);
  process.exit(1);
}

let errors = 0;
let warnings = 0;
let checked = 0;

for (const client of clients) {
  const clientDir = path.join(clientsDir, client);
  const modulesDir = path.join(clientDir, "src", "modules");
  if (!existsSync(modulesDir)) continue;

  const modules = readdirSync(modulesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && (!onlyModule || e.name === onlyModule))
    .map((e) => e.name);

  for (const name of modules) {
    checked++;
    const report = checkModulePortability({
      moduleDir: path.join(modulesDir, name),
      clientNames: clientNamesFor(clientDir),
    });

    const label = `clients/${client}/src/modules/${name}`;
    if (report.clientOnly) {
      console.log(`–  ${label}  client-only: ${report.clientOnly}`);
      continue;
    }
    errors += report.errors.length;
    warnings += report.warnings.length;

    const status = report.errors.length
      ? `✗  ${label}  not movable`
      : report.warnings.length
        ? `!  ${label}  movable, not yet generic`
        : `✓  ${label}  ready to promote (npm run promote-module -- ${client} ${name})`;
    console.log(status);
    for (const e of report.errors) console.log(`     error:   ${e}`);
    for (const w of report.warnings) console.log(`     warning: ${w}`);
  }
}

if (checked === 0) console.log("No client-specific modules found.");
console.log(`\n${checked} module(s) checked: ${errors} error(s), ${warnings} warning(s).`);
process.exit(errors > 0 || (flags.strict && warnings > 0) ? 1 : 0);
