import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { requiredThemeTokens } from "../src/tailwind-preset";
import {
  applyThemeToGlobalsCss,
  checkThemeContrast,
  contrastRatio,
  defaultThemeId,
  findMatchingTheme,
  getTheme,
  hslChannelsToRgb,
  parseRootTokens,
  themeToCss,
  themeTokenNames,
  themes,
} from "../src/themes/themes.mjs";

const templateGlobals = readFileSync(
  `${import.meta.dirname}/../../../templates/starter-template/src/app/globals.css`,
  "utf8"
);

describe("built-in themes", () => {
  it("has the expected themes with unique ids, and a valid default", () => {
    expect(themes.map((t) => t.id)).toEqual(["default", "red", "black", "gray"]);
    expect(getTheme(defaultThemeId)).toBeDefined();
  });

  it("theme token names cover every variable the Tailwind preset uses", () => {
    const names = new Set(themeTokenNames.map((n) => `--${n}`));
    expect(requiredThemeTokens.filter((t) => !names.has(t))).toEqual([]);
  });

  it.each(themes.map((t) => [t.id, t] as const))("%s defines every token", (_id, theme) => {
    expect(Object.keys(theme.tokens).sort()).toEqual([...themeTokenNames].sort());
  });

  it.each(themes.map((t) => [t.id, t] as const))("%s has valid HSL color values", (_id, theme) => {
    for (const [name, value] of Object.entries(theme.tokens)) {
      if (name === "radius") continue;
      expect(() => hslChannelsToRgb(value), `--${name}`).not.toThrow();
    }
  });

  it.each(themes.map((t) => [t.id, t] as const))("%s meets WCAG AA contrast", (_id, theme) => {
    expect(checkThemeContrast(theme.tokens)).toEqual([]);
  });

  it("default theme is navy primary with maroon accents on white", () => {
    const { tokens } = getTheme("default")!;
    const [pr, pg, pb] = hslChannelsToRgb(tokens.primary);
    const [ar, ag, ab] = hslChannelsToRgb(tokens.accent);
    expect(tokens.background).toBe("0 0% 100%");
    expect(pb).toBeGreaterThan(pr); // navy: blue-dominant, dark
    expect(pb).toBeLessThan(128);
    expect(ar).toBeGreaterThan(ag); // maroon: red-dominant, dark
    expect(ar).toBeGreaterThan(ab);
    expect(ar).toBeLessThan(160);
  });

  it("black theme is a dark theme", () => {
    const { tokens } = getTheme("black")!;
    expect(contrastRatio(tokens.background, "0 0% 0%")).toBeLessThan(1.2);
  });
});

describe("theme CSS", () => {
  it.each(themes.map((t) => [t.id, t] as const))(
    "%s round-trips through themeToCss/parseRootTokens",
    (_id, theme) => {
      expect(parseRootTokens(themeToCss(theme))).toEqual(theme.tokens);
    }
  );

  it("the starter template ships the default theme, unmodified", () => {
    expect(findMatchingTheme(templateGlobals)?.id).toBe("default");
  });

  it("switching themes replaces only the theme block", () => {
    const red = applyThemeToGlobalsCss(templateGlobals, getTheme("red")!);
    expect(findMatchingTheme(red)?.id).toBe("red");
    expect(red.startsWith("@tailwind base;")).toBe(true);
    expect(red).toContain("body {\n  @apply bg-background text-foreground;\n}");

    const backToDefault = applyThemeToGlobalsCss(red, getTheme("default")!);
    expect(backToDefault).toBe(templateGlobals);
  });

  it("a fine-tuned theme no longer matches a built-in one", () => {
    const tuned = templateGlobals.replace("--primary: 222 62% 24%;", "--primary: 222 70% 30%;");
    expect(findMatchingTheme(tuned)).toBeUndefined();
    expect(parseRootTokens(tuned).primary).toBe("222 70% 30%");
  });

  it("refuses files without markers unless asked to replace the :root block", () => {
    const legacy = "@tailwind base;\n:root {\n  --primary: 0 0% 9%;\n}\nbody {}\n";
    expect(() => applyThemeToGlobalsCss(legacy, getTheme("gray")!)).toThrow(/No theme block/);

    const upgraded = applyThemeToGlobalsCss(legacy, getTheme("gray")!, { replaceUnmarkedRoot: true });
    expect(findMatchingTheme(upgraded)?.id).toBe("gray");
    expect(upgraded).toContain("body {}");
  });
});

describe("contrast checks", () => {
  it("computes WCAG contrast ratios", () => {
    expect(contrastRatio("0 0% 100%", "0 0% 0%")).toBeCloseTo(21, 5);
    expect(contrastRatio("0 0% 50%", "0 0% 50%")).toBeCloseTo(1, 5);
  });

  it("flags unreadable combinations", () => {
    const tokens = { ...getTheme("default")!.tokens, primary: "50 100% 60%" }; // yellow + white text
    expect(checkThemeContrast(tokens)).toEqual([
      expect.objectContaining({ label: "Primary button text", minimum: 4.5 }),
      expect.objectContaining({ label: "Primary buttons against the page", minimum: 3 }),
    ]);
  });
});
