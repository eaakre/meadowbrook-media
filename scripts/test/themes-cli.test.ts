import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

// @ts-expect-error -- plain .mjs module without type declarations
import { formatThemeList, promptForTheme, resolveThemeChoice } from "../lib/theme-picker.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { setThemeInFile } from "../lib/set-theme.mjs";
// @ts-expect-error -- plain .mjs module without type declarations
import { templateDir } from "../lib/shared.mjs";
import { findMatchingTheme, getTheme } from "../../packages/site-core/src/themes/themes.mjs";

describe("resolveThemeChoice", () => {
  it.each([
    ["", "default"],
    ["1", "default"],
    ["2", "red"],
    ["4", "gray"],
    ["black", "black"],
    [" RED ", "red"],
    ["navy & maroon", "default"],
  ])("%j -> %s", (input, expected) => {
    expect(resolveThemeChoice(input)?.id).toBe(expected);
  });

  it.each(["0", "5", "purple", "1.5"])("rejects %j", (input) => {
    expect(resolveThemeChoice(input)).toBeUndefined();
  });
});

describe("formatThemeList", () => {
  it("lists every theme and marks the default", () => {
    const list = formatThemeList();
    expect(list).toContain("1) Navy & Maroon (default) [default]");
    expect(list).toContain("2) Red [red]");
    expect(list).toContain("3) Black [black]");
    expect(list).toContain("4) Gray [gray]");
    expect(list).not.toContain("\x1b["); // no color codes unless asked
  });

  it("adds true-color swatches when color is on", () => {
    expect(formatThemeList({ color: true })).toContain("\x1b[48;2;23;46;99m"); // navy
  });
});

describe("promptForTheme", () => {
  async function answer(lines: string[]) {
    const input = new PassThrough();
    const output = new PassThrough();
    let printed = "";
    output.on("data", (chunk) => (printed += chunk));
    const result = promptForTheme({ input, output, clientName: "acme-co" });
    for (const line of lines) input.write(`${line}\n`);
    input.end();
    return { theme: await result.catch((e: Error) => e), printed: () => printed };
  }

  it("accepts a number", async () => {
    const { theme, printed } = await answer(["3"]);
    expect(theme.id).toBe("black");
    expect(printed()).toContain("Pick a starting theme for acme-co");
  });

  it("uses the default on Enter", async () => {
    expect((await answer([""])).theme.id).toBe("default");
  });

  it("re-asks after an invalid answer", async () => {
    const { theme, printed } = await answer(["purple", "gray"]);
    expect(theme.id).toBe("gray");
    expect(printed()).toContain(`"purple" isn't one of the options`);
  });

  it("fails cleanly if input closes without an answer", async () => {
    const { theme } = await answer([]);
    expect(theme).toBeInstanceOf(Error);
    expect(theme.message).toMatch(/No theme chosen/);
  });
});

describe("setThemeInFile", () => {
  let dir: string;
  let globalsPath: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "mb-theme-"));
    globalsPath = path.join(dir, "globals.css");
    writeFileSync(globalsPath, readFileSync(path.join(templateDir, "src/app/globals.css"), "utf8"));
  });

  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const current = () => findMatchingTheme(readFileSync(globalsPath, "utf8"))?.id;

  it("switches between built-in themes", () => {
    const result = setThemeInFile({ globalsPath, theme: getTheme("black")! });
    expect(result).toEqual({ changed: true, previous: expect.objectContaining({ id: "default" }) });
    expect(current()).toBe("black");
  });

  it("is a no-op when the theme is already applied", () => {
    expect(setThemeInFile({ globalsPath, theme: getTheme("default")! }).changed).toBe(false);
  });

  it("protects a fine-tuned theme unless forced", () => {
    const tuned = readFileSync(globalsPath, "utf8").replace("--accent: 348 62% 30%;", "--accent: 348 70% 35%;");
    writeFileSync(globalsPath, tuned);

    expect(() => setThemeInFile({ globalsPath, theme: getTheme("red")! })).toThrow(/fine-tuned.*--force/);
    expect(readFileSync(globalsPath, "utf8")).toBe(tuned);

    setThemeInFile({ globalsPath, theme: getTheme("red")!, force: true });
    expect(current()).toBe("red");
  });

  it("upgrades a pre-theme-picker globals.css only with force", () => {
    writeFileSync(globalsPath, "@tailwind base;\n:root {\n  --primary: 0 0% 9%;\n}\n");
    expect(() => setThemeInFile({ globalsPath, theme: getTheme("gray")! })).toThrow(/no theme markers/);

    setThemeInFile({ globalsPath, theme: getTheme("gray")!, force: true });
    expect(current()).toBe("gray");
  });
});
