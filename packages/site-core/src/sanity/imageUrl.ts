import createImageUrlBuilder from "@sanity/image-url";
import type { Image } from "sanity";

import { fixtureImageBuilder, parseFixtureImageRef } from "../preview/placeholderImage";
import { dataset, projectId } from "./env";

const builder = createImageUrlBuilder({ projectId, dataset });

type ImageUrlBuilder = ReturnType<typeof builder.image>;

export function urlFor(source: Image): ImageUrlBuilder {
  // Sample content (fixtures, /module-preview) uses "image-fixture…" refs:
  // serve a local placeholder instead of a cdn.sanity.io URL. Real Sanity
  // asset ids are content hashes, so they never match.
  const fixture = parseFixtureImageRef(source?.asset?._ref);
  if (fixture) return fixtureImageBuilder(fixture) as unknown as ImageUrlBuilder;
  return builder.image(source);
}
