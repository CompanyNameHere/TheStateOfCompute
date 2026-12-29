import type { NextConfig } from "next";

/**
 * Canonical host is derived from NEXT_PUBLIC_SITE_URL so there is exactly one
 * source of truth. It must agree with nginx.conf — when the two disagree they
 * redirect to each other and every request becomes an infinite loop.
 *
 * Alias hosts are overridable with SITE_ALIAS_HOSTS (comma-separated).
 */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://thestateofcompute.com";
const CANONICAL_HOST = (() => {
  try {
    return new URL(siteUrl).host;
  } catch {
    return "thestateofcompute.com";
  }
})();

const ALIAS_HOSTS = (
  process.env.SITE_ALIAS_HOSTS ??
  "www.thestateofcompute.com,stateofcompute.com,www.stateofcompute.com"
)
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter((h) => h.length > 0 && h !== CANONICAL_HOST.toLowerCase());

const isProd = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy.
 *
 * `'unsafe-inline'` is present for scripts because Next.js emits inline
 * bootstrap/flight payloads on every page. Eliminating it requires per-request
 * nonces, which forces every route to render dynamically and gives up static
 * generation for the whole blog. The realistic threat here is low — all post
 * content is authored by a single admin and rendered through Tiptap's
 * escaping serializer — and the directive still blocks script loads from any
 * origin not listed below, which is where injected payloads actually come from.
 *
 * Styles are inline throughout by design (see CODEBASE.md — colours come from
 * CSS variables in inline style props), so 'unsafe-inline' is required there.
 */
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  // React's development build uses eval() for callstack reconstruction, and
  // Turbopack's HMR client connects over a websocket. Neither is true of the
  // production build, so both relaxations are dev-only.
  `script-src 'self' 'unsafe-inline' https://gc.zgo.at${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  // Posts may embed images hosted anywhere; blob:/data: are used by the editor.
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://*.goatcounter.com${isProd ? "" : " ws: http://localhost:*"}`,
  "manifest-src 'self'",
  "media-src 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=()",
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image — see Dockerfile.
  output: "standalone",

  // Don't advertise the framework version.
  poweredByHeader: false,

  // Native modules must not be bundled; they are loaded from node_modules at runtime.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3", "sharp"],

  // This app never uses next/image — uploads are pre-resized to WebP at upload
  // time by /api/upload. Turning the optimizer off removes the /_next/image
  // endpoint entirely, along with its known DoS and SVG-handling CVEs and the
  // vulnerable sharp copy Next bundles for it.
  images: { unoptimized: true },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Never let a proxy or browser cache an authenticated admin page.
        source: "/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },

  async redirects() {
    return ALIAS_HOSTS.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `https://${CANONICAL_HOST}/:path*`,
      permanent: true,
    }));
  },
};

export default nextConfig;
