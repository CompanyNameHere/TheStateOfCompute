import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";

const isDev = process.env.NODE_ENV === "development";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    ...(isDev
      ? [
          Credentials({
            id: "dev-bypass",
            name: "Dev Bypass",
            credentials: {
              bypass: { label: "Bypass Key", type: "text" },
            },
            async authorize(credentials) {
              console.log("[dev-bypass] credentials:", JSON.stringify(credentials));
              console.log("[dev-bypass] DEV_BYPASS_KEY:", JSON.stringify(process.env.DEV_BYPASS_KEY));
              if (credentials?.bypass === process.env.DEV_BYPASS_KEY) {
                return {
                  id: "dev-user",
                  name: "Dev User",
                  email: process.env.AUTHOR_EMAIL || "dev@localhost",
                };
              }
              return null;
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Dev bypass: authorize() already validated the key
      if (account?.provider === "dev-bypass") return true;
      const authorEmail = process.env.AUTHOR_EMAIL;
      if (!authorEmail) return false;
      return user.email === authorEmail;
    },
    async session({ session }) {
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
