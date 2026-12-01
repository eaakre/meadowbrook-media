import type { MetadataRoute } from "next";

import { client } from "../sanity/client";
import { pageSlugsQuery } from "../sanity/queries";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

/**
 * Stock robots.txt. Client route files re-export it:
 *
 *   // src/app/robots.ts
 *   export { robots as default } from "@meadowbrook/site-core/routes";
 */
export function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio", "/theme-preview", "/module-preview"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}

/**
 * Stock sitemap.xml built from Sanity page slugs. Client route files re-export it:
 *
 *   // src/app/sitemap.ts
 *   export { sitemap as default } from "@meadowbrook/site-core/routes";
 */
export async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: string[] = [];
  try {
    slugs = await client.fetch<string[]>(pageSlugsQuery);
  } catch (error) {
    console.error("[sanity] Failed to fetch page slugs for sitemap:", error);
  }

  return [
    { url: siteUrl(), lastModified: new Date() },
    ...slugs
      .filter((slug) => slug !== "index")
      .map((slug) => ({ url: `${siteUrl()}/${slug}`, lastModified: new Date() })),
  ];
}
