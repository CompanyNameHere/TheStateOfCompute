import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Container/PM2 healthcheck target. Must never be cached or prerendered.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Touch the database so a healthy answer means "can actually serve pages",
    // not merely "the Node process is up".
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", at: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "degraded", error: "database" }, { status: 503 });
  }
}
