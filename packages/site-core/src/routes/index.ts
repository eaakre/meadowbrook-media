export {
  createPageRoutes,
  HomePage,
  generateHomeMetadata,
  SlugPage,
  generateSlugMetadata,
  generateStaticParams,
} from "./pages";
export type { CreatePageRoutesOptions } from "./pages";

export { createContactRoute, contactPOST } from "./contact";
export type { CreateContactRouteOptions } from "./contact";

export { robots, sitemap } from "./seo";

export { ThemePreviewPage, themePreviewMetadata, isThemePreviewEnabled } from "./themePreview";

export { createModulePreviewRoutes, modulePreviewMetadata } from "./modulePreview";
export type { CreateModulePreviewOptions } from "./modulePreview";
