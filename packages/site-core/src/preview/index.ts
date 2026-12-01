import type { PageModule, UnknownPageModule } from "../sanity/types";

export { allPageModuleFixtures, pageModuleFixtures, sanityImageFixture } from "./fixtures";
export { isPreviewEnabled } from "./enabled";
export {
  fixtureImageBuilder,
  parseFixtureImageRef,
  placeholderImageDataUri,
} from "./placeholderImage";

/** A sample page made of hand-written content, previewed at /module-preview/<slug>. */
export interface PreviewPage {
  /** URL segment: /module-preview/<slug> (kebab-case). */
  slug: string;
  title: string;
  description?: string;
  modules: (PageModule | UnknownPageModule)[];
}

/**
 * Define sample content for a preview page — no Sanity needed. Start from
 * fixtures and override what you want to see:
 *
 *   definePreviewPage({
 *     slug: "long-content",
 *     title: "Long content",
 *     modules: [
 *       { ...pageModuleFixtures.heroModule, _key: "hero", heading: "A much longer headline ..." },
 *       { ...menuFixture, _key: "menu", items: [] },   // empty state
 *     ],
 *   });
 *
 * The contract test validates every module here against the real schema, so
 * sample content can't silently drift from what editors can actually enter.
 */
export function definePreviewPage<TModules extends (PageModule | UnknownPageModule)[]>(
  page: Omit<PreviewPage, "modules"> & { modules: [...TModules] }
): PreviewPage {
  // Generic so overriding fields on a client/shared module's fixture
  // ({ ...menuFixture, heading: "..." }) typechecks; field names and values
  // are still checked — against the real schema — by the contract test.
  return page;
}
