# Deployment

Two supported paths, both aimed at a Proxmox LXC container:

| Path | When to use it | Entry point |
|---|---|---|
| **Docker** (recommended) | Reproducible, isolated, one-command redeploys | `docker-compose.yml` |
| **Native (Node + PM2)** | You want Ollama on the same host with GPU passthrough, or prefer no container runtime | `ecosystem.config.js` |

Either way nginx on the host terminates TLS and proxies to `127.0.0.1:3000`.
The app **never** binds a public interface — it trusts `X-Forwarded-For` for
rate limiting, which is only safe behind a proxy that sets it.

---

## 1. Create the LXC container

On the **Proxmox host**:

```bash
./deploy/proxmox-create-lxc.sh 110 192.168.1.90/24 192.168.1.1
```

Defaults: Debian 12, 2 cores, 2 GB RAM, 16 GB disk, unprivileged, `onboot=1`.
Override with env vars (`CORES=4 MEMORY=4096 DISK=32 ./deploy/proxmox-create-lxc.sh …`).

The script sets `--features nesting=1,keyctl=1`. Those two flags are what allow
Docker to run inside an *unprivileged* container. Don't drop them and switch to
a privileged container instead — an escape from a privileged LXC is an escape
to the Proxmox host.

To do it by hand in the Proxmox UI: create a Debian 12 CT, leave **Unprivileged**
checked, then Options → Features → tick **Nesting** and **keyctl**.

---

## 2. Provision the container

Get the code in (`git clone` inside the container, or `pct push` a tarball),
then, as root inside the container:

```bash
cd /srv/thestateofcompute && MODE=docker ./deploy/provision.sh
```

Use `MODE=node` for the native path. The script installs Docker (or Node 24 +
PM2), nginx, certbot, ufw and fail2ban, enables unattended security upgrades,
and locks the firewall to SSH + 80 + 443. It is idempotent.

---

## 3. Configure

```bash
cp .env.example .env
openssl rand -base64 32   # → NEXTAUTH_SECRET
openssl rand -hex 32      # → CRON_SECRET
```

Fill in `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `AUTHOR_EMAIL`. In the
Google Cloud console the authorised redirect URI is:

```
https://thestateofcompute.com/api/auth/callback/google
```

**The server refuses to start in production if anything required is missing,
weak, or unsafe** (see `src/lib/env.ts`). It checks that `NEXTAUTH_SECRET` is
at least 32 characters, that `NEXTAUTH_URL` is `https://`, that `CRON_SECRET`
is set, and that `DEV_BYPASS_KEY` is *not* set. A failed check prints every
problem at once and exits non-zero rather than serving in a broken state.

> **Canonical host:** `NEXT_PUBLIC_SITE_URL` in `.env` and the `server_name`
> blocks in `nginx.conf` must agree. `next.config.ts` derives its redirect from
> the env var; if the two disagree, nginx and Next redirect to each other and
> every request becomes an infinite loop.

---

## 4. TLS

Point DNS at the container, then:

```bash
certbot --nginx -d thestateofcompute.com -d www.thestateofcompute.com -d stateofcompute.com -d www.stateofcompute.com
```

Certbot rewrites `nginx.conf` in place, adds the `listen 443 ssl` blocks, and
installs a renewal timer. Only issue certificates *after* DNS resolves, or the
ACME challenge fails.

---

## 5. Deploy

```bash
./deploy/deploy.sh
```

Auto-detects Docker vs PM2. It backs up the SQLite database with
`sqlite3 .backup` (safe against a live writer, unlike `cp`), keeps the last 14
backups in `backups/`, applies migrations, builds, restarts, and polls
`/api/health` until the app answers — exiting non-zero with logs if it doesn't.

### Docker specifics

`docker compose up -d --build` runs three services:

- **migrate** — one-shot, applies `prisma/migrations`, exits. `web` waits on it.
- **web** — the app, published on `127.0.0.1:3000` only.
- **cron** — curls `/api/cron/publish` once a minute to publish scheduled posts.

State lives in bind mounts, owned by uid 1001 (the container's non-root user):

```
data/db/prod.db      the database
data/uploads/        uploaded images
```

Back up that `data/` directory and you have backed up the whole site.

### Native specifics

PM2 runs `.next/standalone/server.js` with `instances: 1`. **Keep it at 1.**
The rate limiter in `src/lib/rate-limit.ts` is per-process, so cluster mode
multiplies every limit by the instance count, and SQLite does not want
concurrent writers from separate processes.

Scheduled publishing needs a cron entry:

```bash
crontab -e
```

```cron
* * * * * curl -fsS -m 30 -H "Authorization: Bearer YOUR_CRON_SECRET" http://127.0.0.1:3000/api/cron/publish > /dev/null
```

---

## Security posture

What's in place, and where it lives:

| Control | Where |
|---|---|
| CSP, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | `next.config.ts` → `headers()` |
| Admin routes blocked at the proxy | `src/proxy.ts` + `authorized` callback in `src/auth.ts` |
| Admin routes blocked again per-page | `auth()` at the top of every `src/app/admin/**` page |
| Single-account sign-in, verified email required | `signIn` callback in `src/auth.ts` |
| Constant-time secret comparison | `src/auth.ts`, `src/app/api/cron/publish/route.ts` |
| Rate limiting (app) | `src/lib/rate-limit.ts` — `/api/pageview`, `/api/upload` |
| Rate limiting (edge) | `nginx.conf` — `/login`, `/api/auth`, `/api/*` |
| Upload validation, decompression-bomb cap, EXIF stripping | `src/app/api/upload/route.ts` |
| Cron + health endpoints restricted to localhost | `nginx.conf` |
| Unknown `Host` headers refused | `nginx.conf` default server → `444` |
| Firewall, fail2ban, auto security updates | `deploy/provision.sh` |
| Non-root container user, `no-new-privileges` | `Dockerfile`, `docker-compose.yml` |

### Known trade-off: `'unsafe-inline'` in the CSP

Next.js emits inline bootstrap and Flight payload scripts on every page.
Removing `'unsafe-inline'` requires per-request nonces, which forces every
route to render dynamically and gives up static generation for the whole blog.

That trade was taken deliberately. The residual risk is low here — all post
content is authored by a single admin account and rendered through Tiptap's
escaping serializer, so there is no untrusted-HTML path into a page. The
directive still blocks script *loads* from any origin not explicitly listed,
which is where injected payloads actually come from.

If the site ever accepts third-party content (comments, webmentions, guest
posts), revisit this and switch to nonces.

---

## Operations

```bash
# Docker
docker compose logs -f web
docker compose ps
docker compose restart web

# PM2
pm2 logs state-of-compute
pm2 status
pm2 reload state-of-compute

# Health (localhost only — nginx blocks it externally)
curl -s http://127.0.0.1:3000/api/health
```

### Backups

`deploy/deploy.sh` snapshots before every deploy. For a scheduled backup, add:

```cron
0 3 * * * sqlite3 /srv/thestateofcompute/data/db/prod.db ".backup '/srv/thestateofcompute/backups/nightly.db'"
```

Also take Proxmox-level snapshots of the container — that covers the uploads
directory and the nginx/TLS config, which the SQLite backup does not.

### Rolling back

```bash
git checkout <previous-tag>
./deploy/deploy.sh
```

If a migration is the problem, restore the pre-deploy snapshot from `backups/`
and redeploy the previous revision. SQLite migrations are not reversible.
