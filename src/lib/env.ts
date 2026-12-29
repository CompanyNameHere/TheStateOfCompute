/**
 * Environment validation — fails fast at server start instead of at
 * first request. Called from `src/instrumentation.ts`.
 *
 * This runs at *runtime*, never at build time, so `next build` still works
 * in an image builder that has no secrets.
 */

export type EnvIssue = { level: "error" | "warn"; key: string; message: string };

const PLACEHOLDERS = new Set([
  "changeme",
  "change-me",
  "replace-me",
  "todo",
  "xxx",
  "xxxx",
  "your-secret-here",
  "secret",
]);

function value(key: string): string {
  return (process.env[key] ?? "").trim();
}

function isBlank(key: string): boolean {
  const v = value(key).toLowerCase();
  return v === "" || PLACEHOLDERS.has(v);
}

/** Collect every problem at once so one restart surfaces the full list. */
export function checkEnv(): EnvIssue[] {
  const issues: EnvIssue[] = [];
  const require_ = (key: string, message: string) => {
    if (isBlank(key)) issues.push({ level: "error", key, message });
  };

  require_("DATABASE_URL", "Path to the SQLite database, e.g. file:/data/prod.db");
  require_("AUTHOR_EMAIL", "The single Google account allowed to sign in to /admin");
  require_("GOOGLE_CLIENT_ID", "Google OAuth client ID");
  require_("GOOGLE_CLIENT_SECRET", "Google OAuth client secret");
  require_("CRON_SECRET", "Bearer token for /api/cron/publish — the route is unusable without it");

  // NextAuth reads AUTH_SECRET or NEXTAUTH_SECRET.
  const secret = value("AUTH_SECRET") || value("NEXTAUTH_SECRET");
  if (secret === "") {
    issues.push({
      level: "error",
      key: "NEXTAUTH_SECRET",
      message: "Session signing key is unset. Generate one with: openssl rand -base64 32",
    });
  } else if (secret.length < 32) {
    issues.push({
      level: "error",
      key: "NEXTAUTH_SECRET",
      message: `Session signing key is only ${secret.length} chars. Use at least 32: openssl rand -base64 32`,
    });
  }

  const siteUrl = value("NEXTAUTH_URL") || value("NEXT_PUBLIC_SITE_URL");
  if (siteUrl === "") {
    issues.push({
      level: "error",
      key: "NEXTAUTH_URL",
      message: "Public origin of the site, e.g. https://thestateofcompute.com",
    });
  } else if (!siteUrl.startsWith("https://")) {
    issues.push({
      level: "error",
      key: "NEXTAUTH_URL",
      message: `Must be https:// in production (got "${siteUrl}"). OAuth cookies are Secure-only.`,
    });
  }

  // A dev-only backdoor must never be reachable in a production process.
  if (!isBlank("DEV_BYPASS_KEY")) {
    issues.push({
      level: "error",
      key: "DEV_BYPASS_KEY",
      message: "Set in a production environment. Remove it — the bypass provider is dev-only.",
    });
  }

  if (isBlank("UPLOAD_DIR")) {
    issues.push({
      level: "warn",
      key: "UPLOAD_DIR",
      message: "Unset — uploads land in ./public/uploads and are lost on redeploy. Point it at a volume.",
    });
  }

  return issues;
}

/**
 * Validate and abort the process on any error-level issue.
 * No-op outside production so local dev stays frictionless.
 */
export function assertEnv(): void {
  if (process.env.NODE_ENV !== "production") return;

  const issues = checkEnv();
  if (issues.length === 0) return;

  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warn");

  for (const w of warnings) {
    console.warn(`[env] warning  ${w.key}: ${w.message}`);
  }

  if (errors.length === 0) return;

  console.error(
    [
      "",
      "  Refusing to start: the environment is not production-safe.",
      "",
      ...errors.map((e) => `    ✗ ${e.key} — ${e.message}`),
      "",
      "  Fix these in your .env (see .env.example) and restart.",
      "",
    ].join("\n")
  );
  process.exit(1);
}
