import { definePreviewPage, pageModuleFixtures } from "@meadowbrook/site-core/preview";

// Sample pages for /module-preview/<slug>: hand-written content to check what
// a client would see, without touching Sanity. Start from fixtures and
// override fields to try real copy, long text, empty states, etc.
//
// Scaffold a new one with: npm run generate -- preview-page <client> <name>
// The contract test validates every module here against the real schema.

// @generated:imports

const { heroModule, cardGridModule, testimonialsModule, faqModule, ctaModule } = pageModuleFixtures;

export const previewPages = [
  definePreviewPage({
    slug: "homepage",
    title: "Sample homepage",
    description: "A typical homepage built from the stock modules.",
    modules: [
      { ...heroModule, _key: "hero", layout: "fullBleed", eyebrow: "Meadowbrook Base", heading: "A headline about what this business does best" },
      { ...cardGridModule, _key: "services", heading: "What we offer" },
      { ...testimonialsModule, _key: "testimonials" },
      { ...faqModule, _key: "faq" },
      { ...ctaModule, _key: "cta", heading: "Ready to get started?" },
    ],
  }),
  // @generated:pages
];
