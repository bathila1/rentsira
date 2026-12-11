import { jsonLdHtml } from "@/lib/json-ld";
/**
 * Renders JSON-LD structured data — one <script> per object, so every block
 * carries its own "@context" (some in-app browsers' scripts read only that
 * form and threw on a top-level array).
 *
 * Centralised so the escaping rule lives in exactly one place: a literal "<"
 * must become the < escape, otherwise a value containing "</script>"
 * would close the tag early and break the page.
 */
export default function JsonLd({ data }: { data: unknown }) {
  const blocks = (Array.isArray(data) ? data : [data]).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(block) }}
        />
      ))}
    </>
  );
}
