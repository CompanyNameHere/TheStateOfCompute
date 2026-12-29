import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

const isDev = process.env.NODE_ENV === "development";

/**
 * The dev-only sign-in bypass is enabled only when NODE_ENV is development
 * AND a key of real length is configured. A short or missing key disables
 * the provider entirely rather than leaving it trivially guessable.
 */
const devBypassKey = (process.env.DEV_BYPASS_KEY ?? "").trim();
const devBypassEnabled = isDev && devBypassKey.length >= 16;

if (isDev && devBypassKey.length > 0 && !devBypassEnabled) {
  console.warn(
    `[auth] DEV_BYPASS_KEY is ${devBypassKey.length} chars; the dev sign-in bypass ` +
      `stays disabled below 16. Set a longer one: openssl rand -hex 24`
  );
}

/** Constant-time compare — no early exit on the first differing byte. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const authorEmail = (process.env.AUTHOR_EMAIL ?? "").trim().toLowerCase();

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Required behind nginx: the forwarded Host header is authoritative.
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    ...(devBypassEnabled
      ? [
          Credentials({
            id: "dev-bypass",
            name: "Dev Bypass",
            credentials: {
              bypass: { label: "Bypass Key", type: "password" },
            },
            async authorize(credentials) {
              const supplied = typeof credentials?.bypass === "string" ? credentials.bypass : "";
              if (!safeEqual(supplied, devBypassKey)) return null;
              return {
                id: "dev-user",
                name: "Dev User",
                email: authorEmail || "dev@localhost",
              };
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      // Dev bypass: authorize() already validated the key in constant time.
      if (account?.provider === "dev-bypass") return devBypassEnabled;

      // Fail closed: with no configured author, nobody may sign in.
      if (!authorEmail) return false;

      // Google can return an account whose address is not verified. Without
      // this check, someone holding an unverified account that claims the
      // author's address would pass the comparison below.
      if (account?.provider === "google" && profile?.email_verified !== true) return false;

      return user.email?.trim().toLowerCase() === authorEmail;
    },

    /**
     * Consulted by the proxy (src/proxy.ts). NextAuth treats this as `true`
     * when absent, so an `export { auth as proxy }` with no `authorized`
     * callback blocks nothing at all.
     */
    authorized({ auth: session }) {
      return !!session?.user;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
