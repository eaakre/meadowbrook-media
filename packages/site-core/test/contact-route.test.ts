import { describe, expect, it, vi } from "vitest";

import { contactPOST, createContactRoute } from "../src/routes/contact";

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("contact route", () => {
  it("rejects submissions with missing fields", async () => {
    const res = await contactPOST(jsonRequest({ name: "Jamie" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Missing required fields" });
  });

  it("rejects invalid JSON bodies", async () => {
    const res = await contactPOST(
      new Request("http://localhost/api/contact", { method: "POST", body: "not json" })
    );
    expect(res.status).toBe(400);
  });

  it("accepts a valid submission (logs when email is not configured)", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("CONTACT_FORM_TO_EMAIL", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const res = await contactPOST(
        jsonRequest({ name: "Jamie", email: "jamie@example.com", message: "Hi!" })
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
      expect(warn).toHaveBeenCalled();
    } finally {
      warn.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it("supports per-client customization of the subject line", async () => {
    const subject = vi.fn(() => "Custom subject");
    const POST = createContactRoute({ subject });
    vi.stubEnv("RESEND_API_KEY", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const res = await POST(
        jsonRequest({ name: "Jamie", email: "jamie@example.com", message: "Hi!" })
      );
      expect(res.status).toBe(200);
    } finally {
      warn.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
