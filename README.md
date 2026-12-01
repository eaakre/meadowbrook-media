# Meadowbrook Media — Freelance Monorepo

Private monorepo for freelance client work. Shared packages hold all the real behavior; each client folder is a thin shell, so a change to shared code updates every client at once.

```
meadowbrook-media/
├── packages/
│   ├── ui-core/            shared React/TS components (@meadowbrook/ui-core)
│   ├── site-core/          shared app logic: PageBuilder, Sanity client/queries,
│   │                       route implementations, studio config, Tailwind preset
│   ├── sanity-schemas/     shared Sanity schema types + extension factories
│   ├── modules/            shared module library: modules promoted from clients
│   └── test-utils/         shared vitest config, fixtures, client contract tests
├── templates/
│   └── starter-template/   thin Next.js shell — copied per client, rarely changes
└── clients/
    └── <client-name>/      one folder per active client project
```

Stack: Next.js (App Router), React, TypeScript, Tailwind, Sanity (embedded studio), Vitest.

## How changes propagate

The old model (copy the whole template per client) meant edits to the template never reached existing clients. Now the template contains almost no logic:

- **Components** live in `packages/ui-core`.
- **Pages, routes, data fetching, PageBuilder, studio config** live in `packages/site-core`. Client route files are 2–3 line re-exports, e.g. `src/app/robots.ts` is `export { robots as default } from "@meadowbrook/site-core/routes";`.
- **Sanity schemas** live in `packages/sanity-schemas`. A client's `sanity.config.ts` is one call to `createStudioConfig()`.
- **Theme plumbing** (semantic Tailwind colors/radius) lives in `@meadowbrook/site-core/tailwind-preset`. Each client's *look* stays in its own `src/app/globals.css`.

Edit any package under `packages/` and every client picks it up immediately in dev and on next build — no publish step, no version bump, no copying.

The few shell files that *are* copied per client are kept identical by CI:

```
npm run check-template-sync   # fails if a client's shell drifted from the template
npm run sync-clients          # copies the template's shell files into every client
```

Customization never requires editing those synced files. They import a small set of per-client **registry** files (`src/site.config.ts`, `src/sanity/schemas.ts`, `src/modules/renderers.tsx`, `test/fixtures.ts`), and client-specific code plugs in there. When the template gains a new registry file, `npm run sync-clients` creates it in older clients but never overwrites one that already exists. The same check makes sure every client's `package.json` declares each `@meadowbrook/*` package the template depends on, and `sync-clients` adds any that are missing. In a true edge case, a client can opt a synced file out via `clients/<name>/.template-sync.json` (`{ "ignore": ["next.config.mjs"] }`), but it then stops receiving updates to that file.

## Getting started

```
npm install
```

## Creating a new client project

```
npm run new-client -- <client-name>                # asks which theme to start from
npm run new-client -- <client-name> --theme black  # non-interactive
```

This copies `templates/starter-template` into `clients/<client-name>`, rewrites names (package name, site name), and applies the theme you pick. Then:

```
cd clients/<client-name>
cp .env.local.example .env.local   # add Sanity project id/dataset
cd ../..
npm install
npm run dev --workspace=<client-name>
```

## Client-specific customization

- **Sample content**: `npm run generate -- preview-page <client> <name>` creates a page of hand-written content at `/module-preview/<name>`, with no Sanity needed.
- **Theme**: start from a built-in theme (`default` navy & maroon, `red`, `black`, `gray`), compare them at `/theme-preview` in dev, switch with `npm run set-theme -- <client> <theme>`, and fine-tune the values in `src/app/globals.css`. See "Theming" in the template README.
- **Site name**: `src/site.config.ts`, used by the layout and the studio title.
- **Nav/footer/copy**: the client's `(site)/layout.tsx` and `contact/page.tsx` are per-client by design.
- **Custom modules, documents and components**: use the generator:

```
npm run generate -- module    <client> pricing-table   # schema + component + fixture + tests, registered everywhere
npm run generate -- document  <client> team-member     # Sanity document + fixture + schema tests, registered in the studio
npm run generate -- component <client> team-card       # plain component + test
npm run generate -- --help
```

The generator checks everything before writing, so a failed run leaves nothing half-done. It rejects names that aren't kebab-case, names that already exist, and names that collide with shared schema types. For a shared type, it suggests a per-client renderer override instead. Scaffold templates live in `scripts/generators/<kind>/*.tpl`, so you can edit them to match your house style.

## Previewing modules without Sanity

Every client has two dev pages that render real components with sample content, with no Sanity project or content needed:

- **`/module-preview`** shows every module the client can use (built-in, shared library, and its own), each rendered from its fixture through the client's real layout and renderers. Labels show where each module comes from and whether this client overrides it. `?module=<type>` isolates one module, and `?theme=<id>` re-themes the whole page, navbar included, with any built-in theme.
- **`/module-preview/<page>`** shows sample pages you write as plain TypeScript in `src/preview/pages/`, rendered exactly like a real page. Scaffold one with `npm run generate -- preview-page <client> <name>`, then spread fixtures and override fields to try real copy, long text, or empty states.

Fixture images (`sanityImageFixture()`) render as local placeholders at the requested size, so nothing goes to `cdn.sanity.io`. Sample pages are validated against the client's real schema by its contract test, so test content can't drift from what editors can actually enter.

A typical loop when changing a shared module:

```
npm run dev --workspace=<client>        # open /module-preview?module=<type>, edit, watch it update
npx vitest --configLoader runner --project modules            # the module's own tests, in watch mode
npm test                                # every client's contract against the change
```

Both preview pages are always on in `next dev` and return 404 in production unless `ENABLE_PREVIEW_PAGES=true` (e.g. on a staging deploy for the client to review). They're also excluded from search engines.

## Sharing a client's module with every client

A module you build for one client can become a shared module later with one command:

```
npm run check-modules                               # which client modules are ready to share
npm run promote-module -- harbor-bistro menu        # move it into @meadowbrook/modules
```

This is a mechanical move because client modules and shared-library modules have the same shape: a self-contained folder (`schema.ts`, `Menu.tsx`, `renderer.tsx`, `types.ts`, `fixture.ts`, `Menu.test.tsx`) that only imports from itself and `@meadowbrook/*` packages. Promotion moves the folder unchanged into `packages/modules/src/`, removes its entries from the client's registries, adds them to the library's registries, and repoints any other imports of the module in that client (e.g. a sample page using its fixture) to `@meadowbrook/modules/<name>/...`. Every client's synced `sanity.config.ts`, page routes and contract test already include the library, so:

- **Every client** gets the module as a page section on its next deploy, with no per-client edits.
- **The original client's content keeps working:** the `_type` and fields don't change, so nothing in its Sanity dataset needs migrating.
- **The module's tests move with it** and run unchanged in the `modules` project, along with a library contract test and every client's contract.
- **You can check it visually in any client** at `/module-preview?module=<type>`, where it's now labelled "shared".
- **Any client can restyle it** without forking: add an entry with the module's `_type` to that client's `src/modules/renderers.tsx`.

Promotion refuses, and changes nothing, if the module can't move as-is, if another client defines a module with the same `_type`, or if the library already has it.

### Keeping modules shareable from day one

`npm run check-modules` (run in CI) checks every client module:

- **Errors** (CI fails): anything that would stop the folder from moving. That means client-only imports (`@/...`, `../../site.config`), missing files, or a schema name that doesn't match the folder. Modules made by `npm run generate` start with none.
- **Warnings** (reported only): things other clients would inherit. That covers hardcoded colors (use theme tokens), hardcoded copy (make it a schema field), the client's name in code, Sanity imports in the presentational component (map data in `renderer.tsx`), and npm packages the library doesn't have (promotion adds them).

A module that is genuinely bespoke (e.g. it talks to one client's booking API) opts out with a comment in its `schema.ts`: `// @portability client-only: <reason>`. The report then lists it as client-only instead of failing.

The design rules behind those checks are in the template README under "Designing modules that can be shared".

## Testing

```
npm test                       # everything: packages, scripts, template, every client
npx vitest --configLoader runner --project <name>    # one project in watch mode (e.g. a client name, site-core)
npm run test:scaffold          # new client + every generator + a promotion -> typecheck + test -> clean up
```

What's covered:

- `packages/ui-core`: component unit tests (rendering, variants, interactions).
- `packages/sanity-schemas`: the full schema compiles with zero problems (via `@sanity/schema`), names are unique, and the extension factories work.
- `packages/site-core`: PageBuilder renders every base module, custom renderers/overrides work, plus `metadataForPage`, the contact API route, the theme and module preview pages, fixture placeholder images, and the built-in themes (every theme defines every token and meets WCAG AA contrast).
- `packages/test-utils`: the schema-validation helpers themselves.
- `packages/modules`: each shared module's own tests, plus a library contract (every shared module is registered, renderable, has a schema-valid fixture, and doesn't collide with a built-in type).
- `scripts`: the generator (output, registry edits, name validation, atomic failure), the theme picker/`set-theme` logic, the portability checker, and promotion (moves, refusals, leaves nothing half-done).
- **Client contract tests**: every client runs `describeClientContract(...)` against its real `sanity.config.ts`. It checks that the schema compiles, every module is registered, renderable and has a fixture, every fixture passes Sanity's own validation rules and uses only defined fields, sample pages use only allowed modules with schema-valid content, and `globals.css` defines every theme token the shared preset needs with colors that meet WCAG AA contrast.
- **Per-client tests**: generated components, modules and documents come with their own Testing Library and schema-rule tests. Any `*.test.ts(x)` you add to a client runs too, and the `@/` alias works.

Some contracts are also enforced at *typecheck* time. For example, adding a base module to `sanity-schemas` won't compile until `test-utils/fixtures.ts` has sample content for it.

CI runs: template-sync check, then the module portability check, typecheck, tests, scaffold smoke test, and builds (all workspaces).

## Ejecting a client to their own repo

See [templates/starter-template/README.md](templates/starter-template/README.md#ejecting-this-client-to-its-own-repo). Short version: copy their `clients/<name>` folder out, publish or vendor the `@meadowbrook/*` packages, swap the dependency versions, and `git init` fresh.

## Notes

- `clients/*` folders are tracked normally in this repo (not git-ignored). If a client needs full isolation instead, eject them (see above) rather than adding them here.
- Keep `packages/ui-core` framework-agnostic where possible; keep client-specific needs in the client folder (or behind the extension points) so shared packages never couple to one client.
