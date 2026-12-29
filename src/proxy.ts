/**
 * Runs before /admin routes render. The actual blocking happens in the
 * `authorized` callback in src/auth.ts — without that callback NextAuth's
 * proxy wrapper lets every request through.
 *
 * Defence in depth only: every admin page and every mutating API route
 * independently calls `auth()`. Never rely on this file alone.
 */
export { auth as proxy } from "@/auth";

export const config = {
  matcher: ["/admin/:path*"],
};
