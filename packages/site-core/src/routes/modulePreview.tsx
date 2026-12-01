import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { PageBuilder, type ModuleRenderers } from "../components/PageBuilder";
import { isPreviewEnabled } from "../preview/enabled";
import { pageModuleFixtures } from "../preview/fixtures";
import type { PreviewPage } from "../preview";
import type { PageModule, UnknownPageModule } from "../sanity/types";
import { getTheme, themes, themeToCss } from "../themes/themes.mjs";

export const modulePreviewMetadata: Metadata = {
  title: "Module preview",
  robots: { index: false, follow: false },
};

type Fixtures = Record<string, UnknownPageModule | PageModule>;
type Source = "built-in" | "shared" | "client";

export interface CreateModulePreviewOptions {
  /** Renderers from @meadowbrook/modules (same as the real page routes use). */
  sharedRenderers?: ModuleRenderers;
  /** This client's renderers (custom modules and overrides). */
  customRenderers?: ModuleRenderers;
  /** Sample content for shared-library modules. */
  sharedFixtures?: Fixtures;
  /** Sample content for this client's modules. */
  customFixtures?: Fixtures;
  /** Hand-written sample pages, served at /module-preview/<slug>. */
  previewPages?: PreviewPage[];
}

interface SearchParams {
  theme?: string;
  module?: string;
}

const BASE_PATH = "/module-preview";

function href(path: string, params: SearchParams) {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  ).toString();
  return query ? `${path}?${query}` : path;
}

/** Re-theme the whole document (layout included) for ?theme=<id>. */
function ThemeOverride({ themeId }: { themeId?: string }) {
  const theme = themeId ? getTheme(themeId) : undefined;
  return theme ? <style>{themeToCss(theme)}</style> : null;
}

function PreviewToolbar({
  path,
  params,
  heading,
  children,
  previewPages,
}: {
  path: string;
  params: SearchParams;
  heading: string;
  children?: ReactNode;
  previewPages: PreviewPage[];
}) {
  const linkClass = (active: boolean) =>
    active ? "font-semibold text-foreground underline" : "text-muted-foreground hover:text-foreground";

  return (
    <div
      data-testid="preview-toolbar"
      className="border-b border-border bg-muted px-4 py-3 text-sm sm:px-6 lg:px-8"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            <span className="font-semibold">{heading}</span>{" "}
            <span className="text-muted-foreground">· sample content, not from Sanity</span>
          </p>
          <nav aria-label="Preview pages" className="flex flex-wrap gap-3">
            <a href={href(BASE_PATH, { theme: params.theme })} className={linkClass(path === BASE_PATH)}>
              All modules
            </a>
            {previewPages.map((page) => (
              <a
                key={page.slug}
                href={href(`${BASE_PATH}/${page.slug}`, { theme: params.theme })}
                className={linkClass(path === `${BASE_PATH}/${page.slug}`)}
              >
                {page.title}
              </a>
            ))}
          </nav>
        </div>
        <nav aria-label="Theme" className="flex flex-wrap gap-3">
          <span className="text-muted-foreground">Theme:</span>
          <a href={href(path, { ...params, theme: undefined })} className={linkClass(!params.theme)}>
            Current (globals.css)
          </a>
          {themes.map((theme) => (
            <a
              key={theme.id}
              href={href(path, { ...params, theme: theme.id })}
              className={linkClass(params.theme === theme.id)}
            >
              {theme.label}
            </a>
          ))}
        </nav>
        {children}
      </div>
    </div>
  );
}

export function createModulePreviewRoutes({
  sharedRenderers = {},
  customRenderers = {},
  sharedFixtures = {},
  customFixtures = {},
  previewPages = [],
}: CreateModulePreviewOptions = {}) {
  // Same precedence as the real page routes: client renderers win.
  const renderers: ModuleRenderers = { ...sharedRenderers, ...customRenderers };

  const entries: { module: UnknownPageModule; source: Source }[] = [
    ...Object.values(pageModuleFixtures).map((module) => ({ module, source: "built-in" as const })),
    ...Object.values(sharedFixtures).map((module) => ({ module, source: "shared" as const })),
    ...Object.values(customFixtures).map((module) => ({ module, source: "client" as const })),
  ];

  /** /module-preview — every module, rendered with its fixture. */
  async function ModuleGalleryPage({
    searchParams: searchParamsPromise,
  }: {
    searchParams?: Promise<SearchParams>;
  }) {
    if (!isPreviewEnabled()) notFound();

    // Next 15+: searchParams is a Promise.
    const searchParams = (await searchParamsPromise) ?? {};
    const visible = searchParams.module
      ? entries.filter((entry) => entry.module._type === searchParams.module)
      : entries;

    return (
      <>
        <ThemeOverride themeId={searchParams.theme} />
        <PreviewToolbar
          path={BASE_PATH}
          params={searchParams}
          heading="Module preview"
          previewPages={previewPages}
        >
          <nav aria-label="Modules" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {entries.map(({ module }) => (
              <a
                key={module._type}
                href={href(BASE_PATH, { theme: searchParams.theme, module: module._type })}
                className={
                  searchParams.module === module._type
                    ? "font-semibold text-foreground underline"
                    : "text-muted-foreground hover:text-foreground"
                }
              >
                {module._type}
              </a>
            ))}
          </nav>
        </PreviewToolbar>

        {visible.map(({ module, source }) => {
          const overridden = source !== "client" && module._type in customRenderers;
          return (
            <section
              key={module._type}
              id={module._type}
              aria-label={`${module._type} (${source})`}
              className="border-t-2 border-dashed border-border"
            >
              <div className="flex flex-wrap items-center gap-2 bg-muted px-4 py-1.5 font-mono text-xs text-muted-foreground sm:px-6 lg:px-8">
                <span className="font-semibold text-foreground">{module._type}</span>
                <span className="rounded-sm border border-border px-1.5">{source}</span>
                {overridden ? (
                  <span className="rounded-sm border border-border px-1.5">overridden by this client</span>
                ) : null}
                {searchParams.module ? null : (
                  <a
                    href={href(BASE_PATH, { theme: searchParams.theme, module: module._type })}
                    className="ml-auto hover:text-foreground"
                  >
                    isolate
                  </a>
                )}
              </div>
              <PageBuilder modules={[module]} renderers={renderers} />
            </section>
          );
        })}

        {visible.length === 0 ? (
          <p className="px-4 py-24 text-center text-muted-foreground">
            No module named “{searchParams.module}”.
          </p>
        ) : null}
      </>
    );
  }

  /** /module-preview/<slug> — a hand-written sample page, rendered like a real page. */
  async function PreviewSamplePage({
    params,
    searchParams: searchParamsPromise,
  }: {
    params: Promise<{ page: string }>;
    searchParams?: Promise<SearchParams>;
  }) {
    if (!isPreviewEnabled()) notFound();

    const { page: pageSlug } = await params;
    const searchParams = (await searchParamsPromise) ?? {};
    const page = previewPages.find((p) => p.slug === pageSlug);
    if (!page) notFound();

    return (
      <>
        <ThemeOverride themeId={searchParams.theme} />
        <PreviewToolbar
          path={`${BASE_PATH}/${page.slug}`}
          params={searchParams}
          heading={`Sample page: ${page.title}`}
          previewPages={previewPages}
        >
          {page.description ? <p className="text-muted-foreground">{page.description}</p> : null}
        </PreviewToolbar>
        <PageBuilder modules={page.modules} renderers={renderers} />
      </>
    );
  }

  return { ModuleGalleryPage, PreviewSamplePage };
}
