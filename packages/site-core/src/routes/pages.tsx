import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { PageBuilder, type ModuleRenderers } from "../components/PageBuilder";
import { client } from "../sanity/client";
import { getPageBySlug, metadataForPage } from "../sanity/getPage";
import { pageSlugsQuery } from "../sanity/queries";

export interface CreatePageRoutesOptions {
  /** Renderers for client-specific page-builder modules. */
  renderers?: ModuleRenderers;
}

/**
 * Build the homepage + catch-all page route implementations.
 * Client route files stay 3 lines and just re-export from here:
 *
 *   // src/app/(site)/page.tsx
 *   export const revalidate = 60;
 *   export { HomePage as default, generateHomeMetadata as generateMetadata } from "@meadowbrook/site-core/routes";
 *
 * Clients with custom modules call `createPageRoutes({ renderers })`
 * once and re-export the result instead.
 */
export function createPageRoutes({ renderers }: CreatePageRoutesOptions = {}) {
  async function generateHomeMetadata(): Promise<Metadata> {
    return metadataForPage(await getPageBySlug("index"));
  }

  async function HomePage() {
    const page = await getPageBySlug("index");

    if (!page) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-24 text-center">
          <h1 className="text-2xl font-semibold">No homepage yet</h1>
          <p className="mt-2 text-muted-foreground">
            Create a Page document in{" "}
            <a href="/studio" className="underline">
              Sanity Studio
            </a>{" "}
            with the slug <code>index</code> to populate this page.
          </p>
        </div>
      );
    }

    return <PageBuilder modules={page.pageBuilder} renderers={renderers} />;
  }

  async function generateStaticParams() {
    try {
      const slugs = await client.fetch<string[]>(pageSlugsQuery);
      return slugs.filter((slug) => slug !== "index").map((slug) => ({ slug }));
    } catch (error) {
      console.error("[sanity] Failed to fetch page slugs:", error);
      return [];
    }
  }

  // Next 15+: route params are a Promise.
  async function generateSlugMetadata({
    params,
  }: {
    params: Promise<{ slug: string }>;
  }): Promise<Metadata> {
    const { slug } = await params;
    return metadataForPage(await getPageBySlug(slug));
  }

  async function SlugPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const page = await getPageBySlug(slug);
    if (!page) notFound();

    return <PageBuilder modules={page.pageBuilder} renderers={renderers} />;
  }

  return {
    HomePage,
    generateHomeMetadata,
    SlugPage,
    generateSlugMetadata,
    generateStaticParams,
  };
}

/** Stock routes (no client-specific modules). */
export const {
  HomePage,
  generateHomeMetadata,
  SlugPage,
  generateSlugMetadata,
  generateStaticParams,
} = createPageRoutes();
