# Codebase Guide — The State of Compute

> **For AI assistants:** Start here. This file is the navigation index for this project.
> Read relevant sections before making changes. Key rule: this is NOT standard Next.js —
> see `AGENTS.md` for version-specific guidance.

---

## What this project is

A self-hosted personal blog with a custom admin CMS. Built with Next.js App Router, Tiptap rich text editor, Prisma (SQLite), NextAuth (Google OAuth), and Tailwind v4.

**Author:** Joost van Tiggelen — tech/philosophy/culture writer  
**Config:** `site.config.ts` at the project root — single source of truth for all integration settings

---

## Quick orientation

```
site.config.ts          Central config (Ollama, SearXNG, GoatCounter, site identity)
src/
  app/
    page.tsx            Public homepage — post list with category filter
    post/[slug]/        Public post page
    admin/              Admin CMS (auth-gated)
      page.tsx          Dashboard
      posts/            Post list + edit routing
      post/[id]/edit/   Post editor page
      analytics/        Analytics dashboard
      settings/         Live config viewer (reads site.config.ts)
    api/
      ai-suggest/       POST — Ollama tag/SEO generation
      posts/            PATCH — save post
      pageview/         POST — record page view (rate limited, slug-validated)
      upload/           POST — image upload
      cron/publish/     GET  — publish due SCHEDULED posts (Bearer CRON_SECRET)
      health/           GET  — container/PM2 healthcheck, hits the DB
  components/
    ui/
      PaperCard.tsx       Stacked-paper card, folded corner, placeholder, cover
      Icons.tsx           Tiny line glyphs (Arrow, Dot, Corner)
    editor/
      PostEditorPage.tsx  Stacked layout shell (editor + sidebar)
      PostEditor.tsx      Tiptap rich text editor
      MetaSidebar.tsx     Post metadata form (title, slug, tags, SEO, AI generate)
      EditorToolbar.tsx   Tiptap formatting toolbar
    blog/
      PostList.tsx        Filter + featured/grid layout (homepage)
      PostCard.tsx        Paper-card post teaser (sizes: lg, md)
      CategoryChips.tsx   Filter chips (homepage)
      ReadingProgress.tsx Accent scroll bar on the article page
    layout/
      Header.tsx          Public topbar (wordmark, nav, theme toggle)
      Footer.tsx          Public footer strip
      AdminSidebar.tsx    Admin nav (Dashboard, Posts, Analytics, Settings)
  lib/
    categories.ts         Category names used by public filters and the editor
    format.ts             formatDate + readingTime for the public blog
    ollama.ts             Ollama helper (generateAiSuggestions, isOllamaReachable)
    goatcounter.ts        GoatCounter API helper (gcFetch)
    analytics.ts          DB-based page view aggregation
    prisma.ts             Prisma client singleton + SQLite pragmas (WAL, FKs)
    slug.ts               Slug generation
    env.ts                Production env validation — aborts boot if unsafe
    rate-limit.ts         In-memory fixed-window limiter + client IP helper
  auth.ts                 NextAuth config (Google OAuth + email whitelist)
  proxy.ts                Next 16 middleware — gates /admin/*
  instrumentation.ts      Startup hook: env check + SQLite pragmas
docs/
  ai-ollama.md           Full guide to the Ollama AI feature
  deployment.md          Proxmox/Docker/PM2 deployment + security posture
deploy/
  proxmox-create-lxc.sh  Creates the LXC (run on the Proxmox host)
  provision.sh           Provisions the container (Docker or Node+PM2)
  deploy.sh              Deploy/redeploy with DB backup + health gate
Dockerfile               Multi-stage: deps → builder → migrator / runner
docker-compose.yml       migrate (one-shot) → web → cron
prisma/
  schema.prisma           DB schema (Post, PageView, Tag)
```

---

## Design system

**Theme:** Paper — printed paper and ink. Warm off-white stock with a fixed fractal-noise grain and a soft vignette over the whole page, serif display + body type, monospace UI chrome, and a single red accent. Content sits on stacked, slightly rotated paper cards. Dark mode is the same system inverted, not a separate design.

**Color tokens** (defined in `src/app/globals.css`, switched via the `.dark` class on `<html>`):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F4F0E6` | `#14131A` | Page + top card surface |
| `--paper-2` | `#ECE6D6` | `#1C1B23` | Sheets behind a card, code blocks |
| `--paper-3` | `#E2DBC7` | `#24222C` | Deepest sheet, placeholder stripes |
| `--ink` | `#1A1A22` | `#ECE7DC` | Body text, headings, hard rules |
| `--ink-soft` | `#3A3A44` | `#C2BCAE` | Deks, excerpts, italic asides |
| `--ink-mute` | `#6F6A5E` | `#857F74` | Monospace meta and chrome |
| `--accent` | `#B7352D` | `#E0665C` | Caret, `▸` markers, links, pills |
| `--rule` | `#C8C0AB` | `#35323D` | Hairline and dashed rules |

The old `--color-bg` / `--color-surface` / `--color-border` / `--color-text` / `--color-secondary` / `--color-muted` names still exist as **aliases** of the tokens above — the admin CMS and editor read them. New public-facing code should use the paper/ink names directly.

**Category colors** — each category has `--cat-bg-light/dark`, `--cat-border-light/dark`, `--cat-text-light/dark` CSS variables set via `[data-category="X"]` selectors. Components use `var(--cat-bg)` / `var(--cat-border)` / `var(--cat-text)` which automatically resolve to the correct mode. Never use `cat.bgLight` etc. directly in component styles. Category pills reuse the `.pill` shape but swap in `var(--cat-text)` / `var(--cat-border)`.

**Fonts** — loaded with `next/font/google` in `src/app/layout.tsx`, exposed as CSS variables:
- `--font-serif` = Source Serif 4 (display + body, roman and italic)
- `--font-mono-face` = JetBrains Mono (labels, metadata, UI chrome)

**Utility classes** (`globals.css`): `.mono` / `.u-kicker` (small uppercase mono label), `.pill` (accent-outlined tag), `.caret` (blinking terminal caret), `.rule-dash` (typed `━` run, clipped), `.paper-stack` / `.paper-card` / `.paper-sheet` (card chrome), `.prose-paper` (article body), `.tsoc-shell` / `.tsoc-feature-grid` / `.tsoc-post-grid` / `.tsoc-related-grid` (public layout).

**Paper cards** — `src/components/ui/PaperCard.tsx` exports `PaperCard` (offset sheets + hover lift, pure CSS so it stays a server component), plus `FoldedCorner`, `Placeholder` (striped stand-in when a post has no `ogImage`), and `CoverImage`. Pass `rotate` from a per-index rotation so a grid never looks machine-stacked.

---

## Key conventions

- **Inline styles over Tailwind for colors** — all color values come from CSS variables, not Tailwind color utilities. This ensures dark mode works without `dark:` class variants.
- **Server components by default** — only add `"use client"` when state, effects, or browser APIs are needed.
- **Prisma 7** — uses adapter pattern, TS-only client, no `@prisma/client` direct import. See memory for quirks.
- **Auth** — `auth()` from `@/auth` in server components; `useSession()` in client components. Admin routes check session at the top of every page. `src/proxy.ts` gates `/admin/*` as well, but that is defence in depth — **never drop the per-page `auth()` check.** (NextAuth's proxy wrapper blocks nothing unless the `authorized` callback exists.)
- **Every mutating API route calls `auth()` first.** Unauthenticated `GET`s must exclude non-`PUBLISHED` posts — post ids are not access control.
- **Secrets are compared in constant time** (`safeEqual` in `src/auth.ts`, `timingSafeEqual` in the cron route) and routes fail closed when a secret is unset.
- **New env vars that must exist in production go in `src/lib/env.ts`** so the server refuses to boot without them, rather than failing at first request.
- **No test suite** — verify UI changes with the preview server.

---

## Integrations

| Integration | Config key | Docs |
|---|---|---|
| Ollama (AI suggestions) | `site.config.ts → ollama` | `docs/ai-ollama.md` |
| SearXNG (web search context) | `site.config.ts → search` | `docs/ai-ollama.md` |
| GoatCounter (analytics) | `site.config.ts → goatcounter` | `src/lib/goatcounter.ts` |
| Google OAuth | `.env` `GOOGLE_CLIENT_ID/SECRET` | `src/auth.ts` |
| PM2 + Nginx | `ecosystem.config.js`, `nginx.conf` | — |

---

## Common tasks

**Add a new admin page:**
1. Create `src/app/admin/<name>/page.tsx` — guard with `auth()` redirect
2. Add to `navItems` in `src/components/layout/AdminSidebar.tsx`

**Add a new API route:**
- Create `src/app/api/<name>/route.ts`
- Auth-gate with `auth()` if admin-only

**Change Ollama model:**
- Edit `ollama.model` in `site.config.ts`, or set `OLLAMA_MODEL` in `.env.local`
- See `docs/ai-ollama.md` for GPU/VRAM guidance

**Add a new category:**
- Edit `src/lib/categories.ts` — add the category name
- Add CSS variable block in `src/app/globals.css` matching the existing pattern

**Modify the post schema:**
- Edit `prisma/schema.prisma` then run `npx prisma db push`

---

## What NOT to do

- Do not hardcode color hex values in component styles — use CSS variables
- Do not import Prisma from anywhere other than `src/lib/prisma.ts`
- Do not put Ollama or external API logic in components — use `src/lib/`
- Do not add `"use client"` to pages that don't need it
- Do not use `cat.bgLight` / `cat.textLight` etc. in components — use `var(--cat-bg)` etc.
