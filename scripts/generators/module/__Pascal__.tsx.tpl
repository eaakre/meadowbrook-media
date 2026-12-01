import { Container, Section } from "@meadowbrook/ui-core";

/**
 * Presentational component: plain props in, markup out. No Sanity or
 * client-specific imports, and colors only via theme tokens (text-foreground,
 * bg-primary, text-accent, ...). Keeping it this way is what lets the module
 * be promoted to every client later (npm run check-modules).
 */
export interface __Pascal__Props {
  heading: string;
  body?: string;
}

export function __Pascal__({ heading, body }: __Pascal__Props) {
  return (
    <Section>
      <Container className="max-w-3xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight">{heading}</h2>
        {body ? <p className="mt-4 text-muted-foreground">{body}</p> : null}
      </Container>
    </Section>
  );
}
