// Homepage — implementation lives in @meadowbrook/site-core; client-specific
// modules are registered in src/modules/renderers.tsx.
import { sharedModuleRenderers } from "@meadowbrook/modules/renderers";
import { createPageRoutes } from "@meadowbrook/site-core/routes";

import { customRenderers } from "@/modules/renderers";

// Next.js needs segment config like `revalidate` declared literally in this file.
export const revalidate = 60;

const { HomePage, generateHomeMetadata } = createPageRoutes({
  renderers: { ...sharedModuleRenderers, ...customRenderers },
});

export default HomePage;
export const generateMetadata = generateHomeMetadata;
