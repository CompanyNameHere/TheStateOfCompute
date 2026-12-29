import { PrismaClient } from "@/generated/prisma/client";

// Use better-sqlite3 adapter for Prisma 7 with SQLite.
// require() rather than import so the native module is never pulled into a
// client bundle.
function createPrismaClient(): PrismaClient {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");

  const dbUrl = process.env.DATABASE_URL ?? "file:./dev.db";
  const dbPath = dbUrl.replace(/^file:/, "");
  const adapter = new PrismaBetterSqlite3({ url: dbPath });

  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * SQLite defaults are tuned for a CLI tool, not a web server. Applied once at
 * startup from src/instrumentation.ts.
 *
 * - journal_mode=WAL   readers no longer block on the writer. Persistent —
 *                      stored in the database file itself.
 * - busy_timeout       wait for a lock instead of instantly throwing SQLITE_BUSY.
 * - synchronous=NORMAL safe with WAL, and much faster than FULL.
 * - foreign_keys=ON    SQLite disables FK enforcement by default, which would
 *                      silently skip the onDelete: Cascade on TagsOnPosts.
 */
export async function applyDatabasePragmas(): Promise<void> {
  await prisma.$executeRawUnsafe("PRAGMA journal_mode = WAL");
  await prisma.$executeRawUnsafe("PRAGMA busy_timeout = 5000");
  await prisma.$executeRawUnsafe("PRAGMA synchronous = NORMAL");
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON");
}
