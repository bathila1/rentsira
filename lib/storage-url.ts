/**
 * Image URLs we are willing to show: only this project's public storage.
 *
 * Owners can write image_urls through the database API, so every page and
 * the share-image renderer re-check them here. The old check allowed any
 * *.supabase.co project, which would let an ad show files hosted elsewhere.
 */
const PUBLIC_STORAGE = `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "")}/storage/v1/object/public/`;

export function isOwnStorageUrl(url: unknown): url is string {
  return (
    typeof url === "string" &&
    url.length < 500 &&
    PUBLIC_STORAGE.startsWith("https://") &&
    url.startsWith(PUBLIC_STORAGE) &&
    !url.includes("..")
  );
}
