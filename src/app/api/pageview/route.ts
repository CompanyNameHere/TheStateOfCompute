import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

// This endpoint is unauthenticated by necessity — it writes a row per public
// page view. Everything below exists to stop it becoming a free way to fill
// the disk with attacker-chosen strings.
const MAX_SLUG_LENGTH = 200;
const MAX_REFERRER_LENGTH = 500;
const MAX_UA_LENGTH = 300;

const BOT_UA = /bot|crawler|spider|slurp|baiduspider|googlebot|bingbot|headless|preview|monitor/i;

/** Slugs this app generates are lowercase alphanumeric plus dashes. */
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

function truncate(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, max);
}

export async function POST(request: Request) {
  try {
    // 60 views/minute per IP is far above real human browsing and far below
    // what it takes to make a dent in the database.
    const limit = rateLimit(`pageview:${clientIp(request)}`, 60, 60_000);
    if (!limit.ok) return tooManyRequests(limit);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const slug = truncate((body as { slug?: unknown }).slug, MAX_SLUG_LENGTH);
    if (!slug || !SLUG_PATTERN.test(slug)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const ua = request.headers.get("user-agent") ?? "";
    if (BOT_UA.test(ua)) return NextResponse.json({ ok: true }); // ignore bots silently

    // Only record views for slugs that actually exist and are public.
    // Without this, arbitrary slugs accumulate as orphan rows.
    const post = await prisma.post.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: { slug: true },
    });
    if (!post) return NextResponse.json({ ok: true });

    await prisma.pageView.create({
      data: {
        slug: post.slug,
        referrer: truncate((body as { referrer?: unknown }).referrer, MAX_REFERRER_LENGTH),
        userAgent: ua.slice(0, MAX_UA_LENGTH) || null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    // Analytics must never surface an error to a reader.
    return NextResponse.json({ ok: false });
  }
}
