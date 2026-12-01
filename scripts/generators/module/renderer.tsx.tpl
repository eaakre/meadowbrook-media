import { moduleRenderer } from "@meadowbrook/site-core";

import { __Pascal__ } from "./__Pascal__";
import type { __Pascal__Module } from "./types";

/**
 * Sanity data -> component props. The data is passed straight through here;
 * if the module gains fields that need mapping (e.g. images), do it in this
 * file so the component stays presentational:
 *
 *   import { urlFor } from "@meadowbrook/site-core";
 *   export const __camel__Renderer = moduleRenderer((m: __Pascal__Module) => (
 *     <__Pascal__ {...m} imageUrl={m.image ? urlFor(m.image).width(800).url() : undefined} />
 *   ));
 */
export const __camel__Renderer = moduleRenderer<__Pascal__Module>(__Pascal__);
