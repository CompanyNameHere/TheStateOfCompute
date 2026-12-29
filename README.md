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
- **`docs/deployment.md`** — Proxmox/Docker/PM2 deployment, and the security posture.
- **`docs/ai-ollama.md`** — the Ollama AI suggestion feature (tags, SEO, web search).
- **`site.config.ts`** — single source of truth for site identity and integration settings.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create + apply a migration (dev) |
| `npm run db:deploy` | Apply pending migrations (production) |
| `npm run db:studio` | Browse the database |
| `npm run seed` | Insert sample placeholder posts — **local only, never in production** |
| `npm run deploy` | Deploy/redeploy on the server (auto-detects Docker vs PM2) |
| `npm run docker:up` | Build and start the container stack |

## Deployment

Self-hosted, aimed at a Proxmox LXC container. Two supported paths — Docker
(`docker-compose.yml`) or native Node + PM2 (`ecosystem.config.js`) — both
behind nginx (`nginx.conf`), which terminates TLS and is the only public entry
point. The app binds loopback only.

**See `docs/deployment.md`** for the full walkthrough, including the helper
scripts in `deploy/` and the security posture.

In production the server validates its environment at startup and **refuses to
boot** if a required secret is missing, too weak, or unsafe (see `src/lib/env.ts`).

SQLite stays a file on disk, so back up `DATABASE_URL`'s target and the uploads
directory together. `deploy/deploy.sh` snapshots the database before every deploy.
