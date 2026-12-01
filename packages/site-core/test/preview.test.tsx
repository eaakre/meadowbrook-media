import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { moduleRenderer, urlFor } from "../src";
import {
  definePreviewPage,
  pageModuleFixtures,
  parseFixtureImageRef,
  placeholderImageDataUri,
  sanityImageFixture,
} from "../src/preview";
import { createModulePreviewRoutes } from "../src/routes";
import { getTheme } from "../src/themes/themes.mjs";

afterEach(() => vi.unstubAllEnvs());

function svgOf(dataUri: string) {
  return decodeURIComponent(dataUri.replace("data:image/svg+xml;charset=utf-8,", ""));
}

describe("fixture images", () => {
  it("parses fixture refs and ignores real Sanity refs", () => {
    expect(parseFixtureImageRef("image-fixturehero-1200x800-jpg")).toEqual({
      id: "fixturehero",
      width: 1200,
      height: 800,
    });
    expect(parseFixtureImageRef("image-9f86d081884c7d659a2feaa0c55ad015a3bf4f1b-2400x1260-jpg")).toBeUndefined();
    expect(parseFixtureImageRef(undefined)).toBeUndefined();
  });

  it("urlFor returns a placeholder at the requested size for fixture images", () => {
    const url = urlFor(sanityImageFixture("hero", 1200, 800)).width(600).height(400).url();
    expect(url.startsWith("data:image/svg+xml")).toBe(true);
    expect(svgOf(url)).toContain('width="600" height="400"');
    expect(svgOf(url)).toContain("600×400");
  });

  it("keeps the asset's aspect ratio when only one dimension is given", () => {
    expect(svgOf(urlFor(sanityImageFixture("x", 1200, 800)).width(300).url())).toContain('width="300" height="200"');
    expect(svgOf(urlFor(sanityImageFixture("x", 1200, 800)).height(100).url())).toContain('width="150" height="100"');
    expect(svgOf(urlFor(sanityImageFixture("x", 480, 160)).url())).toContain('width="480" height="160"');
  });

  it("accepts other builder calls in the chain", () => {
    const url = urlFor(sanityImageFixture()).fit("crop").auto("format").quality(80).width(100).url();
    expect(svgOf(url)).toContain('width="100"');
  });

  it("leaves real Sanity images on the CDN", () => {
    const url = urlFor({
      _type: "image",
      asset: { _ref: "image-9f86d081884c7d659a2feaa0c55ad015a3bf4f1b-2400x1260-jpg", _type: "reference" },
    }).width(100).url();
    expect(url).toContain("https://cdn.sanity.io/images/test-project/test/");
  });

  it("escapes labels so the SVG stays valid XML", () => {
    const svg = svgOf(placeholderImageDataUri(10, 10, `<b>"a&b"</b>`));
    expect(svg).toContain("&lt;b&gt;&quot;a&amp;b&quot;&lt;/b&gt;");
    expect(new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")).toBeNull();
  });
});

type MenuModule = { _type: "menuModule"; _key: string; heading: string };
const menuFixture: MenuModule = { _type: "menuModule", _key: "fixture-menu", heading: "Dinner menu" };
const menuRenderer = moduleRenderer<MenuModule>(({ heading }) => <h2>Menu: {heading}</h2>);

const { ModuleGalleryPage, PreviewSamplePage } = createModulePreviewRoutes({
  sharedRenderers: { menuModule: menuRenderer },
  sharedFixtures: { menuModule: menuFixture },
  customRenderers: { ctaModule: moduleRenderer(() => <div>Client CTA override</div>) },
  previewPages: [
    definePreviewPage({
      slug: "long-copy",
      title: "Long copy",
      description: "Stress test",
      modules: [
        { ...pageModuleFixtures.heroModule, _key: "hero", heading: "A very long headline" },
        { ...menuFixture, _key: "menu" },
      ],
    }),
  ],
});

describe("module gallery", () => {
  it("renders every built-in, shared and client module with a source label", async () => {
    render(await ModuleGalleryPage({}));
    for (const type of Object.keys(pageModuleFixtures)) {
      expect(screen.getByRole("region", { name: `${type} (built-in)` })).toBeInTheDocument();
    }
    const menu = screen.getByRole("region", { name: "menuModule (shared)" });
    expect(within(menu).getByText("Menu: Dinner menu")).toBeInTheDocument();
  });

  it("uses the client's renderers, and flags overrides", async () => {
    render(await ModuleGalleryPage({}));
    const cta = screen.getByRole("region", { name: "ctaModule (built-in)" });
    expect(within(cta).getByText("Client CTA override")).toBeInTheDocument();
    expect(within(cta).getByText("overridden by this client")).toBeInTheDocument();
  });

  it("can isolate one module", async () => {
    render(await ModuleGalleryPage({ searchParams: Promise.resolve({ module: "menuModule" }) }));
    expect(screen.getAllByRole("region")).toHaveLength(1);
  });

  it("re-themes the whole page with ?theme=", async () => {
    const { container } = render(await ModuleGalleryPage({ searchParams: Promise.resolve({ theme: "black" }) }));
    expect(container.querySelector("style")?.textContent).toContain(
      `--background: ${getTheme("black")!.tokens.background};`
    );
  });

  it("ignores unknown themes", async () => {
    const { container } = render(await ModuleGalleryPage({ searchParams: Promise.resolve({ theme: "nope" }) }));
    expect(container.querySelector("style")).toBeNull();
  });

  it("links to each sample page, keeping the theme", async () => {
    render(await ModuleGalleryPage({ searchParams: Promise.resolve({ theme: "red" }) }));
    expect(screen.getByRole("link", { name: "Long copy" })).toHaveAttribute(
      "href",
      "/module-preview/long-copy?theme=red"
    );
  });
});

describe("sample pages", () => {
  it("renders the page's content like a real page", async () => {
    render(await PreviewSamplePage({ params: Promise.resolve({ page: "long-copy" }) }));
    expect(screen.getByRole("heading", { name: "A very long headline" })).toBeInTheDocument();
    expect(screen.getByText("Menu: Dinner menu")).toBeInTheDocument();
    expect(screen.getByText("Stress test")).toBeInTheDocument();
  });

  it("404s for unknown pages", async () => {
    await expect(PreviewSamplePage({ params: Promise.resolve({ page: "missing" }) })).rejects.toThrow(
      /NEXT_NOT_FOUND|NEXT_HTTP_ERROR/
    );
  });
});

it("preview pages 404 in production unless ENABLE_PREVIEW_PAGES=true", async () => {
  vi.stubEnv("NODE_ENV", "production");
  await expect(ModuleGalleryPage({})).rejects.toThrow(/NEXT_NOT_FOUND|NEXT_HTTP_ERROR/);
  await expect(PreviewSamplePage({ params: Promise.resolve({ page: "long-copy" }) })).rejects.toThrow(
    /NEXT_NOT_FOUND|NEXT_HTTP_ERROR/
  );

  vi.stubEnv("ENABLE_PREVIEW_PAGES", "true");
  await expect(ModuleGalleryPage({})).resolves.toBeDefined();
});
