// Catch-all CMS page — implementation lives in @meadowbrook/site-core;
// shared modules come from @meadowbrook/modules, client-specific ones (and
// overrides of shared ones) from src/modules/renderers.tsx.
import { sharedModuleRenderers } from "@meadowbrook/modules/renderers";
import { createPageRoutes } from "@meadowbrook/site-core/routes";

import { customRenderers } from "@/modules/renderers";

export const revalidate = 60;

const { SlugPage, generateSlugMetadata, generateStaticParams } = createPageRoutes({
  renderers: { ...sharedModuleRenderers, ...customRenderers },
});

export default SlugPage;
export const generateMetadata = generateSlugMetadata;
export { generateStaticParams };
