/**
 * Local SVG placeholder images for sample content, so previews and tests
 * never need a Sanity project or network access. Returned as data URIs,
 * which next/image renders without its optimizer.
 */

const FIXTURE_REF = /^image-(fixture[A-Za-z0-9]*)-(\d+)x(\d+)-\w+$/;

export interface FixtureImageInfo {
  id: string;
  width: number;
  height: number;
}

/** Parse a fixture asset ref like "image-fixturehero-1200x800-jpg". */
export function parseFixtureImageRef(ref: string | undefined): FixtureImageInfo | undefined {
  const match = ref?.match(FIXTURE_REF);
  return match ? { id: match[1], width: Number(match[2]), height: Number(match[3]) } : undefined;
}

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

export function placeholderImageDataUri(width: number, height: number, label = `${width}×${height}`) {
  const fontSize = Math.max(10, Math.round(Math.min(width, height) / 18));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#cbd5e1"/><stop offset="1" stop-color="#94a3b8"/></linearGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#g)"/>` +
    `<text x="50%" y="50%" fill="#ffffff" font-family="system-ui, sans-serif" font-size="${fontSize}" ` +
    `text-anchor="middle" dominant-baseline="middle">${escapeXml(label)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Stand-in for @sanity/image-url's builder: records width/height from the
 * chain and returns a placeholder from url(). Every other builder method
 * (fit, auto, quality, ...) is accepted and ignored.
 */
export function fixtureImageBuilder(info: FixtureImageInfo) {
  let width: number | undefined;
  let height: number | undefined;

  const resolve = () => {
    const w = width ?? (height ? Math.round((height * info.width) / info.height) : info.width);
    const h = height ?? Math.round((w * info.height) / info.width);
    return placeholderImageDataUri(w, h);
  };

  const builder: Record<string | symbol, unknown> = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "width") return (w: number) => ((width = w), builder);
        if (prop === "height") return (h: number) => ((height = h), builder);
        if (prop === "url" || prop === "toString") return resolve;
        if (prop === "then" || typeof prop === "symbol") return undefined; // not a promise/iterable
        return () => builder;
      },
    }
  );
  return builder;
}
