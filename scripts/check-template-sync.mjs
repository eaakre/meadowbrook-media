#!/usr/bin/env node
/**
 * Guards the thin per-client shell against drifting from the starter template.
 *
 * Almost all behavior lives in packages/* and reaches clients instantly, but a
 * handful of infrastructure files are copied per client. Those files are meant
 * to stay byte-identical to the template. This script:
 *
 *   node scripts/check-template-sync.mjs           # report drift, exit 1 if any
 *   node scripts/check-template-sync.mjs --write   # copy template versions into clients
 *
 * Missing per-client "seed" files (registries the synced files import) are
 * created from the template with --write, but never overwritten.
 *
 * A client that intentionally customizes a synced file lists it in
 * clients/<name>/.template-sync.json:  { "ignore": ["next.config.mjs"] }
 */
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import { clientsDir, personalize, seedFiles, syncedFiles, templateDir } from "./lib/shared.mjs";

const write = process.argv.includes("--write");

const clients = readdirSync(clientsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

let drifted = 0;

for (const client of clients) {
  const clientDir = path.join(clientsDir, client);
  const ignoreFile = path.join(clientDir, ".template-sync.json");
  const ignored = new Set(
    existsSync(ignoreFile) ? JSON.parse(readFileSync(ignoreFile, "utf8")).ignore ?? [] : []
  );

  // Shared-package dependencies: every @meadowbrook/* package the template
  // depends on must be declared by the client too (package.json is per-client,
  // so it's never overwritten — only missing entries are added).
  const templatePkg = JSON.parse(readFileSync(path.join(templateDir, "package.json"), "utf8"));
  const clientPkgPath = path.join(clientDir, "package.json");
  const clientPkg = JSON.parse(readFileSync(clientPkgPath, "utf8"));
  let pkgChanged = false;
  for (const section of ["dependencies", "devDependencies"]) {
    for (const [dep, version] of Object.entries(templatePkg[section] ?? {})) {
      if (!dep.startsWith("@meadowbrook/") || clientPkg[section]?.[dep]) continue;
      drifted++;
      if (write) {
        clientPkg[section] = Object.fromEntries(
          Object.entries({ ...clientPkg[section], [dep]: version }).sort(([a], [b]) => a.localeCompare(b))
        );
        pkgChanged = true;
        console.log(`added   clients/${client}/package.json ${section}.${dep}`);
      } else {
        console.log(`missing clients/${client}/package.json ${section}.${dep}`);
      }
    }
  }
  if (pkgChanged) writeFileSync(clientPkgPath, JSON.stringify(clientPkg, null, 2) + "\n");

  // Seed files: per-client, only created when missing (upgrades older clients).
  for (const file of seedFiles) {
    const clientFile = path.join(clientDir, file);
    if (existsSync(clientFile)) continue;
    drifted++;
    if (write) {
      mkdirSync(path.dirname(clientFile), { recursive: true });
      writeFileSync(clientFile, personalize(readFileSync(path.join(templateDir, file), "utf8"), client));
      console.log(`seeded  clients/${client}/${file}`);
    } else {
      console.log(`missing clients/${client}/${file} (seed file)`);
    }
  }

  for (const file of syncedFiles) {
    if (ignored.has(file)) continue;

    const templateFile = path.join(templateDir, file);
    const clientFile = path.join(clientDir, file);

    if (!existsSync(templateFile)) continue;

    const templateContents = readFileSync(templateFile, "utf8");
    const clientContents = existsSync(clientFile) ? readFileSync(clientFile, "utf8") : null;

    if (clientContents === templateContents) continue;

    drifted++;
    if (write) {
      mkdirSync(path.dirname(clientFile), { recursive: true });
      writeFileSync(clientFile, templateContents);
      console.log(`synced  clients/${client}/${file}`);
    } else {
      console.log(
        `${clientContents === null ? "missing" : "drifted"} clients/${client}/${file}`
      );
    }
  }
}

if (drifted === 0) {
  console.log(`All ${clients.length} client(s) in sync with templates/starter-template.`);
} else if (write) {
  console.log(`\nUpdated ${drifted} file(s). Review with git diff, then run npm test.`);
} else {
  console.error(
    `\n${drifted} file(s) out of sync. Run \`npm run sync-clients\` to copy template versions over, or add the file to that client's .template-sync.json "ignore" list if the divergence is intentional.`
  );
  process.exit(1);
}
