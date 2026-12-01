import {
  Card,
  CTASection,
  FAQAccordion,
  Grid,
  Hero,
  LogoCloud,
  RichText,
  Section,
  SanityImage,
  Testimonials,
} from "@meadowbrook/ui-core";

import type { ComponentType, ReactNode } from "react";

import { urlFor } from "../sanity/imageUrl";
import type { PageModule, UnknownPageModule } from "../sanity/types";

/**
 * Map of `_type` -> render function for client-specific page-builder
 * modules. Base modules are rendered by site-core; clients only pass
 * renderers for modules they add on top.
 */
export type ModuleRenderers = Record<string, (module: UnknownPageModule) => ReactNode>;

/**
 * Adapt a typed component into a page-builder renderer. The module's Sanity
 * data is passed straight through as props:
 *
 *   export const customRenderers: ModuleRenderers = {
 *     pricingTableModule: moduleRenderer(PricingTable),
 *   };
 */
export function moduleRenderer<TData>(Component: ComponentType<TData>) {
  function renderModule(module: UnknownPageModule) {
    return <Component {...(module as unknown as TData & JSX.IntrinsicAttributes)} />;
  }
  return renderModule;
}

export interface PageBuilderProps {
  modules?: (PageModule | UnknownPageModule)[];
  renderers?: ModuleRenderers;
}

export function PageBuilder({ modules, renderers }: PageBuilderProps) {
  if (!modules?.length) return null;

  return (
    <>
      {modules.map((module) => (
        <PageModuleRenderer key={module._key} module={module} renderers={renderers} />
      ))}
    </>
  );
}

function PageModuleRenderer({
  module,
  renderers,
}: {
  module: PageModule | UnknownPageModule;
  renderers?: ModuleRenderers;
}) {
  const custom = renderers?.[module._type];
  if (custom) return <>{custom(module as UnknownPageModule)}</>;

  return <BaseModuleRenderer module={module as PageModule} />;
}

function BaseModuleRenderer({ module }: { module: PageModule }) {
  switch (module._type) {
    case "heroModule": {
      const layout = module.layout ?? "fullBleed";
      return (
        <Hero
          layout={layout}
          eyebrow={module.eyebrow}
          heading={module.heading}
          body={module.body}
          primaryCta={module.primaryCta}
          secondaryCta={module.secondaryCta}
          media={
            module.image ? (
              layout === "fullBleed" ? (
                <SanityImage
                  src={urlFor(module.image).width(1920).height(1080).url()}
                  alt={module.heading}
                  fill
                />
              ) : (
                <SanityImage
                  src={urlFor(module.image).width(1200).height(900).url()}
                  alt={module.heading}
                />
              )
            ) : undefined
          }
        />
      );
    }

    case "ctaModule":
      return <CTASection heading={module.heading} body={module.body} cta={module.cta} />;

    case "faqModule":
      return (
        <Section>
          <FAQAccordion heading={module.heading} items={module.items} />
        </Section>
      );

    case "testimonialsModule":
      return (
        <Section tone="muted">
          <Testimonials
            heading={module.heading}
            items={module.items.map((item) => ({
              quote: item.quote,
              name: item.name,
              role: item.role,
              avatarUrl: item.avatar
                ? urlFor(item.avatar).width(80).height(80).url()
                : undefined,
            }))}
          />
        </Section>
      );

    case "logoCloudModule":
      return (
        <Section tone="muted">
          <LogoCloud
            heading={module.heading}
            logos={module.logos.map((logo) => ({
              name: logo.name,
              href: logo.href,
              imageUrl: urlFor(logo.image).width(240).height(80).url(),
            }))}
          />
        </Section>
      );

    case "cardGridModule":
      return (
        <Section>
          {module.heading ? (
            <h2 className="mx-auto max-w-6xl px-4 text-center text-3xl font-semibold tracking-tight sm:px-6 lg:px-8">
              {module.heading}
            </h2>
          ) : null}
          <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
            <Grid cols={module.cards.length >= 3 ? 3 : 2}>
              {module.cards.map((card) => (
                <Card
                  key={card.title}
                  title={card.title}
                  body={card.body}
                  href={card.href}
                  media={
                    card.image ? (
                      <SanityImage
                        src={urlFor(card.image).width(600).height(400).url()}
                        alt={card.title}
                      />
                    ) : undefined
                  }
                />
              ))}
            </Grid>
          </div>
        </Section>
      );

    case "richTextModule":
      return (
        <Section>
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <RichText value={module.body} />
          </div>
        </Section>
      );

    default:
      return null;
  }
}
