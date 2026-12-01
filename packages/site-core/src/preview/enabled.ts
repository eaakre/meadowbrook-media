/**
 * Dev-only preview pages (/theme-preview, /module-preview) are always on in
 * `next dev`. In production they 404 unless ENABLE_PREVIEW_PAGES=true, e.g.
 * on a staging deploy. ENABLE_THEME_PREVIEW is the older name, still honored.
 */
export function isPreviewEnabled() {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_PREVIEW_PAGES === "true" ||
    process.env.ENABLE_THEME_PREVIEW === "true"
  );
}
