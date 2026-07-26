import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { slug, referrer } = await request.json();
    if (!slug) return NextResponse.json({ ok: false }, { status: 400 });

    const ua = request.headers.get("user-agent") || "";
    const isBot = /bot|crawler|spider|slurp|baiduspider|googlebot|bingbot/i.test(ua);
    if (isBot) return NextResponse.json({ ok: true }); // ignore bots silently

    await prisma.pageView.create({
      data: { slug, referrer: referrer || null, userAgent: ua },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
