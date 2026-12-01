import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemePreviewPage, isThemePreviewEnabled } from "../src/routes";
import { themes } from "../src/themes/themes.mjs";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("ThemePreviewPage", () => {
  it("renders the current theme plus a panel per built-in theme", () => {
    render(<ThemePreviewPage />);
    expect(screen.getByRole("region", { name: /Current theme/ })).toBeInTheDocument();
    for (const theme of themes) {
      expect(screen.getByRole("region", { name: new RegExp(`"${theme.id}"`) })).toBeInTheDocument();
    }
  });

  it("scopes each theme's CSS variables to its panel", () => {
    render(<ThemePreviewPage />);
    const current = screen.getByRole("region", { name: /Current theme/ });
    expect(current.style.getPropertyValue("--primary")).toBe("");

    for (const theme of themes) {
      const panel = screen.getByRole("region", { name: new RegExp(`"${theme.id}"`) });
      expect(panel.style.getPropertyValue("--primary")).toBe(theme.tokens.primary);
      expect(panel.style.getPropertyValue("--accent")).toBe(theme.tokens.accent);
    }
  });

  it("is hidden in production unless ENABLE_THEME_PREVIEW=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(isThemePreviewEnabled()).toBe(false);
    expect(() => ThemePreviewPage()).toThrow(/NEXT_NOT_FOUND|NEXT_HTTP_ERROR/);

    vi.stubEnv("ENABLE_THEME_PREVIEW", "true");
    expect(isThemePreviewEnabled()).toBe(true);
  });
});
