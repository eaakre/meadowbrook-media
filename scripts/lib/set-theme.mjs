import { readFileSync, writeFileSync } from "node:fs";

import {
  applyThemeToGlobalsCss,
  findMatchingTheme,
  hasThemeBlock,
} from "../../packages/site-core/src/themes/themes.mjs";

/**
 * Replace the theme block in a globals.css file.
 * Throws (without writing) if the current theme was fine-tuned or the file
 * predates theme markers, unless `force` is set.
 * @returns {{ changed: boolean, previous: import("../../packages/site-core/src/themes/themes.d.mts").Theme | undefined }}
 */
export function setThemeInFile({ globalsPath, theme, force = false }) {
  const css = readFileSync(globalsPath, "utf8");
  const previous = findMatchingTheme(css);

  if (!previous && !force) {
    const reason = hasThemeBlock(css)
      ? "the theme has been fine-tuned (it no longer matches a built-in theme)"
      : "globals.css has no theme markers (it predates the theme picker)";
    throw new Error(
      `Not switching: ${reason}. Re-run with --force to replace it. ` +
        "Your current values will be lost, so commit first or note them down."
    );
  }

  if (previous?.id === theme.id) return { changed: false, previous };

  writeFileSync(globalsPath, applyThemeToGlobalsCss(css, theme, { replaceUnmarkedRoot: force }));
  return { changed: true, previous };
}
