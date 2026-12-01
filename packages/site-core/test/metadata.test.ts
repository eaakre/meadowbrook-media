import { describe, expect, it } from "vitest";

import { metadataForPage } from "../src";
import type { PageData } from "../src";

const basePage: PageData = {
  title: "About us",
  slug: { current: "about" },
};

describe("metadataForPage", () => {
  it("returns empty metadata for a missing page", () => {
    expect(metadataForPage(null)).toEqual({});
  });

  it("falls back to the page title", () => {
    const metadata = metadataForPage(basePage);
    expect(metadata.title).toBe("About us");
    expect(metadata.robots).toBeUndefined();
  });

  it("prefers seo.metaTitle and includes the description", () => {
    const metadata = metadataForPage({
      ...basePage,
      seo: { metaTitle: "About — Acme", metaDescription: "All about Acme." },
    });
    expect(metadata.title).toBe("About — Acme");
    expect(metadata.description).toBe("All about Acme.");
    expect(metadata.openGraph?.title).toBe("About — Acme");
  });

  it("sets robots noindex when seo.noIndex is true", () => {
    const metadata = metadataForPage({ ...basePage, seo: { noIndex: true } });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("builds a 1200x630 OG image from the Sanity asset", () => {
    const metadata = metadataForPage({
      ...basePage,
      seo: {
        ogImage: {
          _type: "image",
          asset: { _ref: "image-9f86d081884c7d659a2feaa0c55ad015a3bf4f1b-2400x1260-jpg", _type: "reference" },
        },
      },
    });
    const images = metadata.openGraph?.images as { url: string }[];
    expect(images).toHaveLength(1);
    expect(images[0].url).toContain("cdn.sanity.io");
    expect(images[0].url).toContain("w=1200");
    expect(images[0].url).toContain("h=630");
  });
});
