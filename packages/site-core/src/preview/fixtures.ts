import type { BaseModuleTypeName } from "@meadowbrook/sanity-schemas";

import type { PageModule, SanityImageValue } from "../sanity/types";

/**
 * A Sanity image value for sample content. The "fixture" asset id prefix makes
 * urlFor() return a local placeholder image at the requested size instead of
 * a cdn.sanity.io URL, so previews work without a Sanity project.
 */
export function sanityImageFixture(id = "sample", width = 1200, height = 800): SanityImageValue {
  return {
    _type: "image",
    asset: { _ref: `image-fixture${id}-${width}x${height}-jpg`, _type: "reference" },
  };
}

/**
 * Realistic sample content for every base page-builder module. Used by tests
 * and by the /module-preview pages.
 *
 * `satisfies Record<BaseModuleTypeName, PageModule>` means *typechecking*
 * enforces two contracts (while each entry keeps its specific type, e.g.
 * pageModuleFixtures.heroModule is a HeroModule):
 *   - every module the schema ships has sample content (add a module to
 *     sanity-schemas and this file fails to compile until you add a fixture)
 *   - fixtures match the shape site-core's renderer expects
 */
export const pageModuleFixtures = {
  heroModule: {
    _type: "heroModule",
    _key: "fixture-hero",
    layout: "split",
    eyebrow: "Welcome",
    heading: "Fixture hero heading",
    body: "Hero body copy.",
    image: sanityImageFixture(),
    primaryCta: { label: "Get started", href: "/contact" },
    secondaryCta: { label: "Learn more", href: "/about" },
  },
  ctaModule: {
    _type: "ctaModule",
    _key: "fixture-cta",
    heading: "Fixture CTA heading",
    body: "CTA body copy.",
    cta: { label: "Book a call", href: "/contact" },
  },
  faqModule: {
    _type: "faqModule",
    _key: "fixture-faq",
    heading: "Fixture FAQ heading",
    items: [
      { question: "First question?", answer: "First answer." },
      { question: "Second question?", answer: "Second answer." },
    ],
  },
  testimonialsModule: {
    _type: "testimonialsModule",
    _key: "fixture-testimonials",
    heading: "Fixture testimonials heading",
    items: [
      { quote: "Great work!", name: "Jamie Client", role: "Owner", avatar: sanityImageFixture("avatar", 160, 160) },
      { quote: "Would hire again.", name: "Alex Customer" },
    ],
  },
  logoCloudModule: {
    _type: "logoCloudModule",
    _key: "fixture-logos",
    heading: "Fixture logo cloud heading",
    logos: [
      { name: "Acme", image: sanityImageFixture("logo1", 480, 160), href: "https://example.com" },
      { name: "Globex", image: sanityImageFixture("logo2", 480, 160) },
    ],
  },
  cardGridModule: {
    _type: "cardGridModule",
    _key: "fixture-cards",
    heading: "Fixture card grid heading",
    cards: [
      { title: "Card one", body: "Body one.", image: sanityImageFixture("card1"), href: "/one" },
      { title: "Card two", body: "Body two." },
      { title: "Card three" },
    ],
  },
  richTextModule: {
    _type: "richTextModule",
    _key: "fixture-richtext",
    body: [
      {
        _type: "block",
        _key: "block1",
        style: "normal",
        markDefs: [],
        children: [{ _type: "span", _key: "span1", text: "Fixture rich text paragraph.", marks: [] }],
      },
    ],
  },
} satisfies Record<BaseModuleTypeName, PageModule>;

export const allPageModuleFixtures: PageModule[] = Object.values(pageModuleFixtures);
