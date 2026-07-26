/**
 * Ollama integration — AI-powered tag and SEO suggestions.
 * Configuration lives in site.config.ts (baseUrl, model, timeoutMs).
 * See docs/ai-ollama.md for a full explanation of this module.
 */
import siteConfig from "@/../site.config";

export interface AiSuggestions {
  tags: string[];
  metaTitle: string;
  metaDescription: string;
}

/** Fetch up to `maxResults` search snippets from SearXNG for context. */
async function fetchSearchContext(query: string): Promise<string> {
  const { searxngUrl, maxResults } = siteConfig.search;
  if (!searxngUrl) return "";
  try {
    const url = new URL("/search", searxngUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("categories", "general");
    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(8_000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return "";
    const data = await res.json();
    const snippets: string[] = (data.results ?? [])
      .slice(0, maxResults)
      .map((r: { title?: string; content?: string }) =>
        [r.title, r.content].filter(Boolean).join(" — ")
      );
    return snippets.length
      ? `Web search context for "${query}":\n${snippets.map((s, i) => `${i + 1}. ${s}`).join("\n")}`
      : "";
  } catch {
    return "";
  }
}

/**
 * Ask Ollama to generate tags, a meta title, and a meta description
 * for the given post. Returns null if Ollama is unreachable.
 */
export async function generateAiSuggestions(
  title: string,
  contentText: string
): Promise<AiSuggestions | null> {
  const { baseUrl, model, timeoutMs } = siteConfig.ollama;

  // Trim content to ~1500 chars to keep the prompt lean
  const excerpt = contentText.replace(/<[^>]+>/g, "").slice(0, 1500).trim();

  const searchContext = await fetchSearchContext(title);

  const prompt = `You are an SEO assistant for a tech/philosophy/culture blog called "The State of Compute".
Given the post title and content excerpt below, generate:
1. tags: 3–6 concise lowercase tags (e.g. "ai, hardware, philosophy")
2. metaTitle: an SEO-optimised title under 60 characters
3. metaDescription: a compelling meta description between 120–160 characters

${searchContext ? searchContext + "\n\n" : ""}Post title: ${title}

Content excerpt:
${excerpt}

Respond ONLY with valid JSON in this exact shape, no markdown fences, no explanation:
{"tags":["tag1","tag2"],"metaTitle":"...","metaDescription":"..."}`;

  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt, stream: false }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) return null;

    const data = await res.json();
    const raw: string = data.response ?? "";

    // Extract JSON — model may still wrap in backticks despite instructions
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as Partial<AiSuggestions>;
    return {
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
      metaTitle: typeof parsed.metaTitle === "string" ? parsed.metaTitle : "",
      metaDescription: typeof parsed.metaDescription === "string" ? parsed.metaDescription : "",
    };
  } catch {
    return null;
  }
}

/** Quick health check — returns true if Ollama is reachable. */
export async function isOllamaReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${siteConfig.ollama.baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** List models installed in Ollama. Returns [] if unreachable. */
export async function listOllamaModels(): Promise<string[]> {
  try {
    const res = await fetch(`${siteConfig.ollama.baseUrl}/api/tags`, {
      signal: AbortSignal.timeout(3_000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.models ?? []).map((m: { name: string }) => m.name);
  } catch {
    return [];
  }
}
