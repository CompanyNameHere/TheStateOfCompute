/**
 * Runs once per server process, before the first request is handled.
 */
export async function register() {
  // Only the Node.js server runtime — not the edge/proxy runtime, where
  // process.exit and the native SQLite driver are unavailable.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // `next build` also evaluates this module. A build machine legitimately has
  // no secrets and no database, so do nothing there — only when actually serving.
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  // Refuse to serve with an unsafe production environment.
  const { assertEnv } = await import("@/lib/env");
  assertEnv();

  // Put SQLite into WAL mode etc. Non-fatal: a failure here degrades
  // performance but the app still works, and the healthcheck will surface a
  // genuinely unreachable database.
  try {
    const { applyDatabasePragmas } = await import("@/lib/prisma");
    await applyDatabasePragmas();
  } catch (error) {
    console.error("[startup] failed to apply SQLite pragmas:", error);
  }
}
