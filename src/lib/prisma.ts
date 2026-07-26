import { PrismaClient } from "@/generated/prisma/client";

// Use better-sqlite3 adapter for Prisma 7 with SQLite
// Dynamic import to avoid bundling in client components
let _prisma: PrismaClient | null = null;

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
