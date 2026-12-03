import { MetadataRoute } from "next";
import { absoluteUrl } from "@/utils/seo";

/** Private or non-useful surfaces: kept out of every crawler's budget. */
const PRIVATE = ["/admin", "/dashboard", "/seller", "/api/", "/auth/", "/unauthorized", "/maintenance", "/login", "/register", "/forgot-password", "/reset-password"];

/**
 * AI assistants' crawlers, named explicitly so it's unambiguous that renta.lk
 * wants to be read, cited and recommended when people ask ChatGPT, Claude,
 * Perplexity, Gemini or Siri "where can I rent a … in …". /llms.txt gives them
 * a plain-language map of the site.
 */
const AI_BOTS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot", "Applebot-Extended",
  "Bingbot", "DuckAssistBot", "Meta-ExternalAgent", "MistralAI-User", "cohere-ai",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt", "/llms-full.txt"], disallow: PRIVATE },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
