import type { NextConfig } from "next";

// stateofcompute.com is canonical. Every other hostname we serve issues a
// permanent, path- and query-preserving redirect to it so SEO consolidates on
// the short domain.
const CANONICAL_HOST = "stateofcompute.com";
const ALIAS_HOSTS = [
  "www.stateofcompute.com",
  "thestateofcompute.com",
  "www.thestateofcompute.com",
];

const nextConfig: NextConfig = {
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
