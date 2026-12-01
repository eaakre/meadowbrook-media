import {
  Button,
  Card,
  CTASection,
  FAQAccordion,
  Grid,
  Hero,
  Input,
  Navbar,
  Section,
} from "@meadowbrook/ui-core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import { isPreviewEnabled } from "../preview/enabled";
import { themes, themeToCss, themeToStyle, type Theme } from "../themes/themes.mjs";

/** @deprecated use isPreviewEnabled from @meadowbrook/site-core/preview */
export const isThemePreviewEnabled = isPreviewEnabled;

export const themePreviewMetadata: Metadata = {
  title: "Theme preview",
  robots: { index: false, follow: false },
};

const swatches = [
  ["background", "bg-background"],
  ["foreground", "bg-foreground"],
  ["primary", "bg-primary"],
  ["secondary", "bg-secondary"],
  ["muted", "bg-muted"],
  ["accent", "bg-accent"],
  ["border", "bg-border"],
  ["destructive", "bg-destructive"],
] as const;

function ThemePanel({ id, title, description, theme }: {
  id: string;
  title: string;
  description: string;
  theme?: Theme;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      style={theme ? (themeToStyle(theme) as CSSProperties) : undefined}
      className="overflow-hidden rounded-lg border border-border bg-background text-foreground"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border px-6 py-5">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {swatches.map(([name, className]) => (
            <div key={name} className="text-center text-xs text-muted-foreground">
              <div className={`h-8 w-8 rounded-md border border-border ${className}`} />
              <div className="mt-1">{name}</div>
            </div>
          ))}
        </div>
      </div>

      <Navbar
        logo="Client Name"
        links={[
          { label: "About", href: "#" },
          { label: "Services", href: "#" },
        ]}
        cta={{ label: "Contact", href: "#" }}
      />

      <Hero
        layout="centered"
        eyebrow="Eyebrow label"
        heading="A headline for the homepage"
        body="Supporting copy in the muted foreground color, sitting on the page background."
        primaryCta={{ label: "Primary action", href: "#" }}
        secondaryCta={{ label: "Secondary", href: "#" }}
      />

      <div className="flex flex-wrap justify-center gap-3 pb-12">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="accent">Accent</Button>
        <Button variant="ghost">Ghost</Button>
      </div>

      <Section tone="muted">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Grid cols={3}>
            <Card title="Card title" body="Cards sit on muted sections with a border." />
            <Card title="Another card" body="Radius comes from the --radius token." />
            <Card title="Third card" body="Text uses foreground and muted-foreground." />
          </Grid>
        </div>
      </Section>

      <Section>
        <FAQAccordion
          heading="FAQ"
          items={[
            { question: "Where do these colors come from?", answer: "The :root block in src/app/globals.css." },
            { question: "Can I fine-tune them?", answer: "Yes — edit any value; this page updates live in dev." },
          ]}
        />
        <div className="mx-auto mt-10 max-w-md px-4">
          <Input placeholder="Form input" aria-label="Sample input" />
        </div>
      </Section>

      <CTASection heading="Inverted call-to-action" body="Inverted sections swap foreground and background." cta={{ label: "Get started", href: "#" }} />

      {theme ? (
        <details className="border-t border-border px-6 py-4 text-sm">
          <summary className="cursor-pointer font-medium">CSS for this theme</summary>
          <pre className="mt-3 overflow-x-auto rounded-md bg-muted p-4 text-xs text-foreground">
            {themeToCss(theme)}
          </pre>
        </details>
      ) : null}
    </section>
  );
}

export function ThemePreviewPage() {
  if (!isThemePreviewEnabled()) notFound();

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-12">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Theme preview</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Every built-in theme, rendered with the real components. Switch this client with{" "}
          <code>npm run set-theme -- &lt;client&gt; &lt;theme&gt;</code>, then fine-tune the values
          in <code>src/app/globals.css</code>.
        </p>
        <nav className="mt-4 flex flex-wrap gap-4 text-sm">
          <a href="#current" className="underline">Current</a>
          {themes.map((theme) => (
            <a key={theme.id} href={`#theme-${theme.id}`} className="underline">
              {theme.label}
            </a>
          ))}
        </nav>
      </header>

      <ThemePanel
        id="current"
        title="Current theme (this client's globals.css)"
        description="What the site looks like right now, including any fine-tuning."
      />

      {themes.map((theme) => (
        <ThemePanel
          key={theme.id}
          id={`theme-${theme.id}`}
          title={`${theme.label} — "${theme.id}"`}
          description={theme.description}
          theme={theme}
        />
      ))}
    </main>
  );
}
