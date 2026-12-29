#!/usr/bin/env bash
#
# Deploy / redeploy The State of Compute.
# Run from the project root on the server.
#
#   ./deploy/deploy.sh              # auto-detects docker vs pm2
#   MODE=node ./deploy/deploy.sh    # force the native path
#
# Always takes a database backup before applying migrations.

set -euo pipefail

APP_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_ROOT"

log()  { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
fail() { printf '\033[31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

[[ -f .env ]] || fail ".env is missing. Copy .env.example and fill it in."

# Auto-detect the deployment mode from what's on the box.
if [[ -z "${MODE:-}" ]]; then
  if command -v docker >/dev/null 2>&1 && docker compose ls >/dev/null 2>&1; then
    MODE=docker
  else
    MODE=node
  fi
fi

# ── Back up the database before anything can touch it ──────────────────────
if [[ "$MODE" == "docker" ]]; then
  # docker-compose.yml mounts ./data/db at /data, where Prisma opens prod.db.
  # DATABASE_URL in .env describes the native deployment path and is overridden
  # inside the container, so it is not the host-side Docker database location.
  DB_PATH="$APP_ROOT/data/db/prod.db"
else
  DB_PATH="$(grep -E '^DATABASE_URL=' .env | head -1 | sed -E 's/^DATABASE_URL=["'"'"']?file:([^"'"'"']*)["'"'"']?.*/\1/')"
fi
if [[ -n "$DB_PATH" && -f "$DB_PATH" ]]; then
  BACKUP_DIR="${BACKUP_DIR:-$APP_ROOT/backups}"
  mkdir -p "$BACKUP_DIR"
  STAMP="$(date +%Y%m%d-%H%M%S)"
  log "Backing up database → $BACKUP_DIR/prod-$STAMP.db"
  # .backup is safe against a live writer; plain cp is not.
  sqlite3 "$DB_PATH" ".backup '$BACKUP_DIR/prod-$STAMP.db'"
  # Keep the last 14 backups.
  ls -1t "$BACKUP_DIR"/prod-*.db 2>/dev/null | tail -n +15 | xargs -r rm --
else
  log "No existing database found — skipping backup (first deploy?)"
fi

if [[ -d .git ]]; then
  log "Pulling latest code"
  git pull --ff-only
fi

if [[ "$MODE" == "docker" ]]; then
  log "Rebuilding and restarting containers"
  # `migrate` runs as a dependency of `web` and exits before the app starts.
  docker compose up -d --build
  docker image prune -f >/dev/null || true

  log "Waiting for health"
  for i in $(seq 1 30); do
    if [[ "$(docker compose ps --format '{{.Health}}' web 2>/dev/null)" == "healthy" ]]; then
      log "Deployed. Container is healthy."
      exit 0
    fi
    sleep 2
  done
  docker compose logs --tail=50 web
  fail "Container did not become healthy. Logs above."
fi

# ── Native (PM2) path ──────────────────────────────────────────────────────
log "Installing dependencies"
npm ci

log "Generating Prisma client"
npx prisma generate

log "Applying migrations"
npx prisma migrate deploy

log "Building"
NODE_ENV=production npm run build

# The standalone server does not include these two directories; Next expects
# them to be copied in after the build.
log "Assembling standalone bundle"
cp -r public .next/standalone/
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/

log "Restarting via PM2"
mkdir -p logs
if pm2 describe state-of-compute >/dev/null 2>&1; then
  pm2 reload ecosystem.config.js --update-env
else
  pm2 start ecosystem.config.js
fi
pm2 save

log "Waiting for health"
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    log "Deployed. App is healthy."
    exit 0
  fi
  sleep 2
done
pm2 logs state-of-compute --lines 50 --nostream || true
fail "App did not become healthy. Logs above."
