# Client Starter Template

A **thin shell** around the shared packages: Next.js 14 (App Router) + TypeScript + Tailwind + Sanity (embedded studio at `/studio`). Almost all behavior lives in `@meadowbrook/ui-core`, `@meadowbrook/site-core` and `@meadowbrook/sanity-schemas`, so improvements to those packages reach every client without touching this folder.

Don't run this template in place — it's meant to be copied into `clients/<name>` via `npm run new-client -- <name>` (see the root README).

## What's actually in here

| Kind | Files | Rule |
| --- | --- | --- |
| **Synced** | `src/app/theme-preview/page.tsx`, `src/app/(site)/module-preview/**`, `src/preview/routes.ts`, `sanity.config.ts`, `vitest.config.ts`, `test/contract.test.tsx`, `src/app/(site)/page.tsx`, `[slug]/page.tsx`, `api/contact/route.ts`, `robots.ts`, `sitemap.ts`, `studio/.../page.tsx`, `next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, `sanity.cli.ts`, `postcss.config.mjs` | Identical in every client; enforced by `npm run check-template-sync`. Never edit these in a client. |
| **Registries** (seed files) | `src/site.config.ts`, `src/sanity/schemas.ts`, `src/modules/renderers.tsx`, `test/fixtures.ts`, `src/preview/pages.ts` | Per-client. The synced files import them, so this is where customization plugs in. `npm run generate` edits these for you. |
| **Per-client** | `src/app/globals.css` (theme), `src/app/layout.tsx`, `(site)/layout.tsx`, `(site)/contact/page.tsx`, `package.json`, `.env.local.example`, anything you add under `src/` | Theme, nav/footer, copy, and client-specific code. |

## Sanity

- Studio lives at `/studio` (embedded, no separate deploy needed).
- Base schema types (page + page-builder modules, post, seo, link) come from `@meadowbrook/sanity-schemas`; `sanity.config.ts` just calls `createStudioConfig()`.
- Content is modeled as `page` documents (`title`, `slug`, `seo`, and a `pageBuilder` array of typed modules: `heroModule`, `ctaModule`, `faqModule`, `testimonialsModule`, `logoCloudModule`, `cardGridModule`, `richTextModule`).
- `PageBuilder` in `@meadowbrook/site-core` maps each module to its `ui-core` component. The homepage renders the `page` with slug `index`; every other page is served from `(site)/[slug]`.

### Adding a module for every client

The easiest route is to generate it in any client and promote it straight away:

```
npm run generate -- module <client> testimonial-slider
npm run promote-module -- <client> testimonial-slider
```

It then lives in `packages/modules` with its tests, and every client has it. The original core set (`heroModule`, `ctaModule`, ...) is hand-wired across `sanity-schemas`, `site-core`, `ui-core` and `test-utils` instead. To add to that core set, add the schema type in `packages/sanity-schemas` (and its name to `baseModuleTypeNames`), a case to `PageBuilder`, and a fixture in `packages/test-utils` (typechecking enforces this last step).

### Adding client-specific code

Use the generator from the repo root. Everything it creates is wired in and tested from the first run:

```
npm run generate -- module    <client> pricing-table   # page-builder module
npm run generate -- document  <client> team-member     # Sanity document type
npm run generate -- component <client> team-card       # plain React component
```

A **module** gets a self-contained folder, `src/modules/pricing-table/`:

| File | Role |
| --- | --- |
| `schema.ts` | The Sanity schema (what editors fill in) |
| `PricingTable.tsx` | Presentational component: plain props in, markup out |
| `renderer.tsx` | Maps Sanity data to component props (e.g. turns images into URLs) |
| `types.ts` | The module's Sanity data type |
| `fixture.ts` | Realistic sample content |
| `PricingTable.test.tsx` | Component, page-builder and schema-rule tests |

It's registered in `src/sanity/schemas.ts` (studio + page builder), `src/modules/renderers.tsx` (rendering) and `test/fixtures.ts` (contract test), and it appears as a section type in `/studio` straight away. Every file imports only from its own folder and `@meadowbrook/*` packages, so the folder can later move to the shared library unchanged (see "Designing modules that can be shared").

When you add fields, update `schema.ts`, the props in `PricingTable.tsx`, and `fixture.ts` together. If something needs mapping, do it in `renderer.tsx`. The tests will point out anything you miss, e.g. an `Unknown field "body"` error if the fixture still uses a renamed field.

To **restyle a shared module for one client**, whether built-in (`heroModule`) or from the shared library, add an entry keyed by its `_type` to `src/modules/renderers.tsx` (e.g. `heroModule: moduleRenderer(AcmeHero)`). Client entries take precedence over shared ones. The generator refuses to create a module with a shared name and tells you this.

### Designing modules that can be shared

Even a module only one client wants today might be wanted by every client a year from now. These habits keep that a one-command change (`npm run promote-module`) instead of a rewrite. `npm run check-modules` checks the mechanical ones.

1. **Client-specific values are content, not code.** The restaurant name above a menu, a footnote, a phone number: make each one an optional schema field (with an `initialValue` if useful). The original client keeps its text, now in its own Sanity dataset, and the next client enters theirs.
2. **Colors and radius come from theme tokens only** (`text-accent`, `bg-primary`, `border-border`, `rounded-md`). Then the module follows each client's theme automatically, dark themes included.
3. **Keep the component presentational.** Give it plain props (strings, URLs, arrays) and put any Sanity-specific work (image URLs, references, Portable Text) in `renderer.tsx`.
4. **Keep the folder self-contained.** Import only from inside the folder and from `@meadowbrook/*` packages, never `@/...` or a client's `site.config`.
5. **Vary behavior through options, not forks.** If another client needs a different layout, add a `layout`/`variant` field to the schema (like `heroModule`'s `layout`) instead of copying the module.
6. **Name it for what it is, not who it's for.** Use `menu`, not `harbor-bistro-menu`: the name becomes the `_type` stored in content, and it can't change later without migrating that content.

**After a module is shared, treat it like the built-in modules.** Adding optional fields is safe. Renaming or removing a field, or changing its type, affects every client's content and needs a Sanity content migration in each client's dataset. Every client's contract test runs against the shared module in CI, so breaking changes show up there first.

A module that will only ever make sense for one client opts out with `// @portability client-only: <reason>` at the top of its `schema.ts`.



You can also do all of this by hand. The `// @generated:*` comments in the registry files are only insertion points for the generator, so keep them in place.

## Previewing with sample content

You don't need Sanity content to see what the client will see:

- **`/module-preview`** renders every module available to this client (built-in, shared, and this client's own) from its fixture, inside the real site layout with this client's renderers. Use `?module=<type>` to isolate one module and `?theme=<id>` to try a built-in theme on the whole page.
- **`/module-preview/<slug>`** renders a sample page from `src/preview/pages/`, exactly like a real page. `src/preview/pages.ts` ships with a sample homepage; add more with `npm run generate -- preview-page <client> <name>`:

```ts
export const dinnerPreviewPage = definePreviewPage({
  slug: "dinner",
  title: "Dinner page",
  modules: [
    { ...pageModuleFixtures.heroModule, _key: "hero", layout: "fullBleed",
      heading: "Seafood from the morning's catch", image: sanityImageFixture("harbor", 1920, 1080) },
    { ...menuFixture, _key: "menu", heading: "Tonight's menu" },   // a client or shared module
  ],
});
```

`sanityImageFixture(id, width, height)` renders as a local placeholder image, so no Sanity project is needed. The contract test checks every sample page: its modules must be allowed on this client's pages, have renderers, and pass schema validation. A typo'd field or a renamed schema field fails `npm test` rather than going stale quietly.

These pages are always on in `next dev` and return 404 in production unless `ENABLE_PREVIEW_PAGES=true`.

## Testing

Run `npm test` at the repo root, or `npx vitest --configLoader runner --project <client-name>` for a single client (watch mode).

- **`test/contract.test.tsx`** (synced) runs the shared client contract against this client's real `sanity.config.ts`:
  - the schema compiles and type names are unique
  - every page-builder module is registered, has a renderer and has a fixture
  - every module and document fixture passes Sanity's own validation rules (required fields, etc.) and uses only fields the schema defines
  - a page containing every module renders
  - every sample page in `src/preview/pages.ts` uses allowed modules with schema-valid content
  - `globals.css` defines every CSS variable the shared Tailwind preset uses, and its colors meet WCAG AA contrast
- **Generated tests** sit next to the code they cover. Component tests use Testing Library. Schema tests use `validateModuleAgainstSchema` / `validateDocumentAgainstSchema` from `@meadowbrook/test-utils/schema-validation`, so you can assert rules like "heading is required".
- Any `*.test.ts(x)` file you add under `src/` or `test/` runs automatically. The `@/` import alias works in tests.

## Theming

`ui-core` components never hardcode colors or radius. They use semantic Tailwind classes (`bg-primary`, `text-accent`, `border-border`, `rounded-md`, etc.), which the shared preset maps to CSS variables. Those variables are defined in one block in this client's `src/app/globals.css`, so that block is the whole look of the site.

### Built-in themes

| Theme | Look |
| --- | --- |
| `default`: Navy & Maroon | White background, navy primary, gray neutrals, maroon accents |
| `red` | White background, bold red primary, warm grays, charcoal accents |
| `black` | Dark mode: black background, white primary, charcoal grays |
| `gray` | Soft gray background, slate primary, cool grays, dark slate accents |

- **Pick one when creating the client:** `npm run new-client -- acme-co` asks you to choose (or pass `--theme red`).
- **Preview them all:** run `npm run dev --workspace=<client>` and open `/theme-preview`. It shows the client's current theme next to every built-in one, rendered with the real components, plus the CSS for each. It's always on in dev. Set `ENABLE_PREVIEW_PAGES=true` in a staging deploy's **build** environment so the client can choose; the page is prerendered, so the flag is read at build time. Leave it unset in production, where the page returns 404 and is excluded from search engines. (`ENABLE_THEME_PREVIEW`, the older name, still works.)
- **Switch later:** `npm run set-theme -- <client> <theme>`. If the theme has been fine-tuned, this refuses unless you add `--force`, because your edits would be lost.

The built-in themes are defined in `packages/site-core/src/themes/themes.mjs`. Adding a theme there makes it available to the picker, the preview page and the tests.

### Fine-tuning

Edit the values between `/* @theme:start */` and `/* @theme:end */` in `src/app/globals.css`. Keep those two marker comments so `set-theme` can still find the block. Values are HSL channels without the `hsl()` wrapper (`--primary: 222 62% 24%;`), so Tailwind can apply opacity modifiers (`bg-primary/90`).

- **Colors:** `--primary`/`--primary-foreground` drive primary buttons and the navbar CTA. `--accent`/`--accent-foreground` drive eyebrow labels, FAQ icons and accent buttons. `Section tone="inverted"` (used by `CTASection`) swaps `--foreground`/`--background`, so it adapts automatically, dark themes included.
- **Radius:** change `--radius`. The preset derives `rounded-sm`/`md`/`lg` from it, so cards, buttons and inputs update together.
- **Fonts:** not yet tokenized. Load the font with `next/font` in `src/app/layout.tsx` and put its `className` on `<body>`; no Tailwind changes are needed. (`tailwind.config.ts` is synced, so shared theme extensions belong in `@meadowbrook/site-core/tailwind-preset`.)

While you tune, the `/theme-preview` page's "Current theme" panel updates live. The client's contract test checks the result: every token the preset needs must be defined, and the pairs ui-core renders together must meet WCAG AA contrast (4.5:1 for text, 3:1 for buttons against the page). A failure names the exact pair, e.g. `Primary button text: --primary-foreground on --primary is 2.1:1 (needs 4.5:1)`.

## Ejecting this client to its own repo

1. Copy `clients/<name>` out to a new folder.
2. Publish the `@meadowbrook/*` packages (e.g. to GitHub Packages) if the client still needs them, or vendor the relevant source into the new repo.
3. Update the dependency versions in `package.json` from `"*"` to the published versions.
4. `git init` and push to the client's own repo.
