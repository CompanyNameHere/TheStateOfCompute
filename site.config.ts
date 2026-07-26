/**
 * site.config.ts — Central configuration for The State of Compute
 *
 * This is the single file you edit to configure the site and its
 * integrations. Environment variables override these defaults when set,
 * so the file works as-is for local dev and .env handles production.
 *
 * AI assistants: see CODEBASE.md for a full guide to this project.
 */

const siteConfig = {
  // ── Site identity ──────────────────────────────────────────────────
  name: "The State of Compute",
  tagline: "Written by humans",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  author: process.env.AUTHOR_EMAIL || "",

  // ── Ollama (local AI for tag/SEO suggestions) ──────────────────────
  // Start Ollama: https://ollama.com — then run `ollama pull llama3.2:3b`
  // If Ollama runs on a different machine on your LAN, change baseUrl to
  // that machine's IP, e.g. "http://192.168.1.50:11434"
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
    // Model used for tag + SEO generation. `ollama list` shows installed models.
    // Recommended: "llama3.2:3b" (fast) or "llama3.1:8b" (higher quality)
    // gemma4:4b is the recommended model for GTX 1080 (8GB VRAM).
    // Install: ollama pull gemma4:4b
    // For a lighter fallback: ollama pull gemma4:2b
    model: process.env.OLLAMA_MODEL || "gemma4:4b",
    // Max time to wait for a response (ms). Increase for large/slow models.
    timeoutMs: Number(process.env.OLLAMA_TIMEOUT_MS) || 30_000,
  },

  // ── SearXNG (optional web search context for SEO generation) ───────
  // Self-host SearXNG with Docker: https://searxng.github.io/searxng/
  // Leave empty to generate suggestions from post content only.
  search: {
    searxngUrl: process.env.SEARXNG_URL || "",
    // Max search result snippets to include in the AI prompt
    maxResults: 4,
  },

  // ── GoatCounter (privacy-friendly analytics) ───────────────────────
  // Sign up at https://www.goatcounter.com or self-host.
  // Set GOATCOUNTER_SITE to your site code (e.g. "mysite" for mysite.goatcounter.com)
  // Set GOATCOUNTER_API_TOKEN for admin analytics dashboard enrichment.
  goatcounter: {
    site: process.env.GOATCOUNTER_SITE || "",
    apiToken: process.env.GOATCOUNTER_API_TOKEN || "",
  },
};

export default siteConfig;
export type SiteConfig = typeof siteConfig;
