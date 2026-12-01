import { NextResponse } from "next/server";
import { Resend } from "resend";

interface ContactBody {
  name?: string;
  email?: string;
  message?: string;
}

export interface CreateContactRouteOptions {
  /** "From" address for the notification email. Must be a verified Resend sender. */
  from?: string;
  /** Subject line builder. */
  subject?: (body: { name: string; email: string }) => string;
}

/**
 * Build the POST handler for the contact form API route.
 * Client route files re-export it:
 *
 *   // src/app/api/contact/route.ts
 *   export { contactPOST as POST } from "@meadowbrook/site-core/routes";
 */
export function createContactRoute({
  from = "Website contact form <onboarding@resend.dev>",
  subject = ({ name }) => `New contact form submission from ${name}`,
}: CreateContactRouteOptions = {}) {
  return async function POST(request: Request) {
    const body: ContactBody | null = await request.json().catch(() => null);

    if (!body?.name || !body?.email || !body?.message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { name, email, message } = body;

    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.CONTACT_FORM_TO_EMAIL;

    if (!apiKey || !to) {
      console.warn(
        "[contact] RESEND_API_KEY or CONTACT_FORM_TO_EMAIL not set — logging submission instead of sending an email.",
        { name, email, message }
      );
      return NextResponse.json({ ok: true });
    }

    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: subject({ name, email }),
      text: message,
    });

    if (error) {
      console.error("[contact] Resend error:", error);
      return NextResponse.json({ error: "Failed to send message" }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  };
}

/** Stock contact POST handler. */
export const contactPOST = createContactRoute();
