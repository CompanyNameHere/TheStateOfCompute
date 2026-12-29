import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

// Scheduled publishing must not be cached — it mutates on every call.
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function GET(request: Request) {
  const secret = (process.env.CRON_SECRET ?? "").trim();

  // Fail closed. Previously an unset CRON_SECRET compared against the literal
  // string "Bearer undefined", which any caller could simply send.
  if (secret.length < 16) {
    console.error("[cron/publish] CRON_SECRET is unset or too short — refusing to run.");
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!safeEqual(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const result = await prisma.post.updateMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: now },
    },
    data: {
      status: "PUBLISHED",
      publishedAt: now,
    },
  });

  return NextResponse.json({ published: result.count, at: now.toISOString() });
}
