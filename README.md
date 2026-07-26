# The State of Compute

A self-hosted personal blog with a custom admin CMS. Written by humans.

Next.js App Router · Tiptap editor · Prisma (SQLite) · NextAuth (Google OAuth) · Tailwind v4.

## Getting started

```bash
npm install
npx prisma migrate dev
npm run dev
```

The site runs at http://localhost:3000; the CMS lives at `/admin` (sign in with Google, or use
`DEV_BYPASS_KEY` locally).

Copy `.env.example` to `.env.local` and fill it in before the first run.

## Documentation

- **`CODEBASE.md`** — start here. Directory map, design system tokens, conventions, common recipes.
- **`AGENTS.md`** — notes for AI assistants working in this repo.
- **`docs/ai-ollama.md`** — the Ollama AI suggestion feature (tags, SEO, web search).
- **`site.config.ts`** — single source of truth for site identity and integration settings.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:studio` | Browse the database |
| `npm run seed` | Insert sample placeholder posts — **local only, never in production** |

## Deployment

Self-hosted behind Nginx, run under PM2 — see `ecosystem.config.js` and `nginx.conf`.
SQLite stays a file on disk, so back up `DATABASE_URL`'s target and `public/uploads/`
together.
