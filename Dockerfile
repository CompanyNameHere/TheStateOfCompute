# syntax=docker/dockerfile:1
#
# The State of Compute — production image.
#
# Debian slim rather than Alpine on purpose: both native dependencies
# (better-sqlite3 and sharp) ship glibc prebuilds, so nothing has to be
# compiled at image build time. On musl/Alpine, better-sqlite3 falls back to
# node-gyp and needs a full toolchain.
#
# Node 24: better-sqlite3 publishes prebuilds for 20.x–25.x, and Next 16
# requires >=20.9.
ARG NODE_VERSION=24-bookworm-slim

# ── deps ──────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS deps
WORKDIR /app

# better-sqlite3 and sharp normally install a glibc prebuild and never compile
# (see the note above). But prebuild-install fetches that binary from GitHub at
# build time, and on a slow or flaky link it gives up with "Request timed out"
# and falls back to `node-gyp rebuild` — which fails on slim, because there is
# no Python or compiler. That turns a transient network blip into a hard build
# failure. Installing the toolchain here makes the fallback path actually work.
# It costs nothing at runtime: this is a build stage, and only node_modules is
# copied forward into builder/runner.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

# ── builder ───────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Prisma's schema engine links against OpenSSL, which the slim image omits.
# Without it, `prisma migrate` fails with a confusing install message.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# The Prisma client is generated into src/generated/prisma and is gitignored,
# so it must be regenerated here. A dummy URL is enough — generate never
# connects to the database.
ARG DATABASE_URL="file:/tmp/build.db"
ENV DATABASE_URL=${DATABASE_URL}
RUN npx prisma generate

# generateStaticParams in /post/[slug] queries the database at build time, but
# the real database is a runtime volume that does not exist yet. Create an
# empty schema-correct one so the build sees zero published posts and defers
# every post page to on-demand rendering. This throwaway file is not copied
# into the runner stage.
RUN npx prisma migrate deploy

# NEXT_PUBLIC_* values are inlined into the client bundle at build time, so the
# canonical site URL has to be known here rather than at container start.
ARG NEXT_PUBLIC_SITE_URL="https://thestateofcompute.com"
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}

# Same story for the GoatCounter site code. The root layout reads it at module
# scope, so statically prerendered pages bake the value in at build time — an
# empty value here means no tracker in the HTML no matter what the container's
# runtime env says. The site code is public (it is in the script tag); the API
# token is NOT and stays runtime-only.
ARG GOATCOUNTER_SITE=""
ENV GOATCOUNTER_SITE=${GOATCOUNTER_SITE}

ENV NODE_ENV=production
RUN npm run build

# ── migrator ──────────────────────────────────────────────────────────────
# One-shot init container: owns the Prisma CLI and the migration history.
# Run by the `migrate` service in docker-compose.yml before the app starts.
#
# Runs as root on purpose. Fresh named volumes and freshly created bind-mount
# directories are root-owned, so the unprivileged app user (1001) could not
# create the database file. This applies migrations and then hands the state
# directories to 1001, which makes a first run work with no host-side setup.
FROM builder AS migrator
WORKDIR /app
ENV NODE_ENV=production
RUN mkdir -p /data /uploads
CMD ["sh", "-c", "npx prisma migrate deploy && chown -R 1001:1001 /data /uploads"]

# ── runner ────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION} AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL="file:/data/prod.db" \
    UPLOAD_DIR="/app/public/uploads" \
    # sharp on glibc over-allocates arenas per thread without this.
    MALLOC_ARENA_MAX=2

# tini reaps zombies and forwards signals, so `docker stop` is a clean exit
# rather than a 10-second SIGKILL wait.
RUN apt-get update \
    && apt-get install -y --no-install-recommends tini wget \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

# Standalone output already contains a pruned node_modules and server.js.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Next's output-file tracing walks `require` graphs, so it copies sharp's JS
# shims but silently drops the native payload they dlopen: @img/sharp-libvips-*
# arrives with only its 28-byte index.js and no libvips-cpp.so. The route then
# fails to import at runtime with ERR_DLOPEN_FAILED, which surfaces as a 500 on
# /api/upload — before any handler code (including the auth check) can run.
# Restoring the real @img tree from deps fixes it. Same reasoning for
# better-sqlite3, whose compiled .node is loaded the same way.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@img ./node_modules/@img
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3

# Mount points for the two pieces of state that must outlive the container.
# Created and owned here so empty bind mounts/volumes inherit the ownership.
RUN mkdir -p /data /app/public/uploads && chown -R nextjs:nodejs /data /app/public/uploads

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]
