# AI Suggestions — Ollama Integration

> **For AI assistants:** This document explains the Ollama-powered tag and SEO generation feature.
> The canonical index of all project docs is in `CODEBASE.md` at the project root.

---

## What this feature does

When editing a post in the admin, the **✦ Generate** button (in the SEO section of the post editor sidebar) calls a local Ollama instance to generate:

- `tags` — 3–6 concise lowercase tags
- `metaTitle` — SEO-optimised title under 60 characters
- `metaDescription` — compelling meta description between 120–160 characters

The generated values populate the form fields. The author can edit before saving.

Optionally, if a SearXNG instance is configured, the top search results for the post title are injected as context into the prompt, giving the model awareness of what's currently ranking.

---

## File map

| File | Role |
|---|---|
| `site.config.ts` | **Central config** — Ollama URL, model name, timeout, SearXNG URL |
| `src/lib/ollama.ts` | Core logic: `generateAiSuggestions()`, `isOllamaReachable()`, `listOllamaModels()` |
| `src/app/api/ai-suggest/route.ts` | POST endpoint. Auth-gated. Calls `generateAiSuggestions()` and returns JSON |
| `src/components/editor/MetaSidebar.tsx` | UI — `handleAiGenerate()` calls `/api/ai-suggest`, populates form fields |
| `src/app/admin/settings/page.tsx` | Admin page showing live config + Ollama status |

---

## How to configure

All configuration lives in **`site.config.ts`** at the project root. Environment variables override the defaults (see `.env.example`).

```ts
// site.config.ts
ollama: {
  baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
  model: process.env.OLLAMA_MODEL || "gemma4:4b",
  timeoutMs: Number(process.env.OLLAMA_TIMEOUT_MS) || 30_000,
},
search: {
  searxngUrl: process.env.SEARXNG_URL || "",  // leave empty to disable
  maxResults: 4,
},
```

The **Settings** page at `/admin/settings` shows the current resolved config and a live Ollama reachability check.

---

## Recommended model for GTX 1080 (8 GB VRAM)

The site owner has a GTX 1080 with **8 GB VRAM**.

**Recommended: `gemma4:4b` (Gemma 4 E4B)**

- Requires ~6 GB VRAM at Q4 quantisation — fits comfortably in 8 GB
- Good quality for SEO copy and tag generation
- Install: `ollama pull gemma4:4b`

**Fallback: `gemma4:2b` (Gemma 4 E2B)**

- Runs on basically any GPU — guaranteed to fit in 8 GB
- Slightly lower quality but very fast
- Install: `ollama pull gemma4:2b`

**Do NOT use on this GPU:**
- `gemma4:12b` — requires ~10–12 GB VRAM, will not fit
- `gemma4:26b` / `gemma4:27b` — requires 16–20 GB VRAM
- Any 70B+ model — requires 40+ GB VRAM

To change the model, either:
1. Edit `site.config.ts` → `ollama.model`
2. Or set `OLLAMA_MODEL=gemma4:4b` in `.env.local`

---

## Web search context (SearXNG)

If `search.searxngUrl` is set, `generateAiSuggestions()` in `src/lib/ollama.ts` will:

1. Call `GET {searxngUrl}/search?q={title}&format=json&categories=general`
2. Take the top `maxResults` result titles and snippets
3. Prepend them to the Ollama prompt as "Web search context"

This makes the generated copy aware of current ranking content for the topic.

**Self-hosting SearXNG with Docker:**
```bash
docker run -d \
  -p 8080:8080 \
  -e BASE_URL=http://localhost:8080 \
  -e INSTANCE_NAME=local-search \
  searxng/searxng
```

Then set `SEARXNG_URL=http://localhost:8080` in `.env.local`.

> SearXNG must be configured to allow the JSON API. In `settings.yml`, ensure `search.formats` includes `json`.

---

## API contract

**POST `/api/ai-suggest`**

Auth: requires active session (admin only)

Request body:
```json
{ "title": "Post title", "content": "Optional content excerpt" }
```

Success response (`200`):
```json
{
  "tags": ["ai", "hardware", "philosophy"],
  "metaTitle": "SEO-optimised title under 60 chars",
  "metaDescription": "A compelling 120–160 character description."
}
```

Error responses:
- `401` — not authenticated
- `400` — missing title
- `503` — Ollama unreachable or returned no parseable JSON

---

## Prompt strategy

The prompt in `src/lib/ollama.ts → generateAiSuggestions()`:
- Strips HTML from content, truncates to 1500 characters
- Instructs the model to respond with **raw JSON only** (no markdown fences)
- Includes a JSON regex extraction fallback in case the model wraps the response anyway
- Times out after `ollama.timeoutMs` (default 30s) using `AbortSignal.timeout`

---

## Adding new AI features

If you want to extend this (e.g. auto-generate excerpts, suggest categories):

1. Add a new function to `src/lib/ollama.ts` following the `generateAiSuggestions` pattern
2. Either reuse `/api/ai-suggest` (add fields to the response) or create a new route under `src/app/api/`
3. Call from the relevant component with a loading state

Do not put Ollama fetch logic directly in components or server components — keep it in `src/lib/ollama.ts` so the config import and error handling stay centralised.
