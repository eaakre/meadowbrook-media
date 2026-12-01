// Every page-builder module rendered with sample content, inside the real
// site layout. Dev only (or ENABLE_PREVIEW_PAGES=true). ?theme=<id> re-themes.
export const dynamic = "force-dynamic";

export { ModuleGalleryPage as default } from "@/preview/routes";
export { modulePreviewMetadata as metadata } from "@meadowbrook/site-core/routes";
