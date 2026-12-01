#!/usr/bin/env node
/**
 * End-to-end check that the starter template + every generator still produce
 * a client that typechecks and passes its tests against the *current* shared
 * packages. Catches generator scaffolds rotting when site-core/test-utils APIs
 * change — something no existing client would reveal. Always cleans up.
 *
 *   npm run test:scaffold
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { clientsDir, rootDir } from "./lib/shared.mjs";

const name = "zz-scaffold-smoke";
const clientDir = path.join(clientsDir, name);

// The promotion step writes to the real shared library; snapshot it so the
// finally block can always put it back exactly as it was.
const promoted = "zz-smoke-widget";
const libraryDir = path.join(rootDir, "packages", "modules");
const libraryFiles = ["package.json", "src/schemas.ts", "src/renderers.tsx", "src/fixtures.ts"];
const librarySnapshot = new Map(
  libraryFiles.map((file) => [file, readFileSync(path.join(libraryDir, file), "utf8")])
);

const run = (cmd, args, cwd = rootDir) => {
  console.log(`\n$ ${cmd} ${args.join(" ")}`);
  // npx is a .cmd shim on Windows, which can only be spawned through a shell.
  execFileSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
};

if (existsSync(clientDir)) rmSync(clientDir, { recursive: true, force: true });

let failed = false;
try {
  run("node", ["scripts/new-client.mjs", name, "--theme", "red"]);
  run("node", ["scripts/set-theme.mjs", name, "black"]);
  run("node", ["scripts/generate.mjs", "module", name, "pricing-table"]);
  run("node", ["scripts/generate.mjs", "module", name, "menu"]);
  run("node", ["scripts/generate.mjs", "component", name, "team-card"]);
  run("node", ["scripts/generate.mjs", "document", name, "team-member"]);
  run("node", ["scripts/generate.mjs", "module", name, promoted]);
  run("node", ["scripts/generate.mjs", "preview-page", name, "long-copy"]);

  // A sample page that uses the module about to be promoted, so the smoke
  // test covers promotion rewriting the client's other imports of it.
  const samplePage = path.join(clientDir, "src", "preview", "pages", "long-copy.ts");
  writeFileSync(
    samplePage,
    `import { zzSmokeWidgetFixture } from "@/modules/${promoted}/fixture";\n` +
      readFileSync(samplePage, "utf8").replace(
        "modules: [",
        'modules: [\n    { ...zzSmokeWidgetFixture, _key: "widget", heading: "Overridden heading" },'
      )
  );
  run("node", ["scripts/check-template-sync.mjs"]);
  run("node", ["scripts/check-modules.mjs", name]);
  run("npx", ["tsc", "--noEmit"], clientDir);
  run("npx", ["vitest", "run", "--configLoader", "runner", "--project", name]);

  // Promote a freshly generated module to the shared library, then make sure
  // the library, the module's own tests, and the client all still pass.
  run("node", ["scripts/promote-module.mjs", name, promoted]);
  run("npx", ["tsc", "--noEmit"], libraryDir);
  run("npx", ["tsc", "--noEmit"], clientDir);
  run("npx", ["vitest", "run", "--configLoader", "runner", "--project", "modules", "--project", name]);
  console.log("\nScaffold smoke test passed.");
} catch (error) {
  failed = true;
  console.error(error instanceof Error ? error.message : error);
  console.error("\nScaffold smoke test FAILED (see output above).");
} finally {
  rmSync(clientDir, { recursive: true, force: true });
  rmSync(path.join(libraryDir, "src", promoted), { recursive: true, force: true });
  for (const [file, content] of librarySnapshot) writeFileSync(path.join(libraryDir, file), content);
}

process.exit(failed ? 1 : 0);
