import { buildLlmsTxt } from "@/lib/llms";

// Regenerated at most once an hour.
export const revalidate = 3600;

export async function GET() {
  const body = await buildLlmsTxt({ full: false });
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
