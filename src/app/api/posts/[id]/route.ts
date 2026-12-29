import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug, ensureUniqueSlug } from "@/lib/slug-server";
import { renderTiptapContent } from "@/lib/tiptap-html";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const session = await auth();

  const post = await prisma.post.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } } },
  });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Unauthenticated callers see published posts only. Post ids are cuids, but
  // "hard to guess" is not an access control — drafts and scheduled posts
  // (embargoed content) must not be readable by URL.
  if (!session && post.status !== "PUBLISHED") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(post);
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let scheduledAt = post.scheduledAt;
  if (body.scheduledAt !== undefined) {
    if (body.scheduledAt === null || body.scheduledAt === "") {
      scheduledAt = null;
    } else if (typeof body.scheduledAt === "string") {
      const parsed = new Date(body.scheduledAt);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json({ error: "Invalid scheduled date" }, { status: 400 });
      }
      scheduledAt = parsed;
    } else {
      return NextResponse.json({ error: "Invalid scheduled date" }, { status: 400 });
    }
  }
  if (body.status === "SCHEDULED" && !scheduledAt) {
    return NextResponse.json(
      { error: "Scheduled posts require a publication date" },
      { status: 400 }
    );
  }

  // Handle slug uniqueness
  let slug = body.slug ?? post.slug;
  if (body.title && !body.slug) {
    slug = await ensureUniqueSlug(generateSlug(body.title), id);
  } else if (body.slug && body.slug !== post.slug) {
    slug = await ensureUniqueSlug(body.slug, id);
  }

  // Pre-render HTML from Tiptap JSON if content changed
  let contentHtml = post.contentHtml;
  if (body.content && body.content !== post.content) {
    contentHtml = renderTiptapContent(body.content);
  }

  // Handle tags
  let tagsOperation = {};
  if (body.tags !== undefined) {
    const rawTagNames: unknown[] = Array.isArray(body.tags)
      ? body.tags
      : typeof body.tags === "string"
        ? body.tags.split(",")
        : [];
    const tagNames = [
      ...new Set(
        rawTagNames
          .filter((name): name is string => typeof name === "string")
          .map((name) => name.trim())
          .filter(Boolean)
      ),
    ];

    // Upsert all tags, then reconnect
    const tagRecords = await Promise.all(
      tagNames.map((name) =>
        prisma.tag.upsert({ where: { name }, update: {}, create: { name } })
      )
    );

    tagsOperation = {
      tags: {
        deleteMany: {},
        create: tagRecords.map((tag) => ({ tagId: tag.id })),
      },
    };
  }

  // Determine publish time
  let publishedAt = post.publishedAt;
  if (body.status === "PUBLISHED" && !post.publishedAt) {
    publishedAt = new Date();
  }

  const updated = await prisma.post.update({
    where: { id },
    data: {
      title: body.title ?? post.title,
      slug,
      excerpt: body.excerpt ?? post.excerpt,
      content: body.content ?? post.content,
      contentHtml,
      status: body.status ?? post.status,
      scheduledAt,
      publishedAt,
      category: body.category ?? post.category,
      metaTitle: body.metaTitle ?? post.metaTitle,
      metaDescription: body.metaDescription ?? post.metaDescription,
      ogImage: body.ogImage ?? post.ogImage,
      ...tagsOperation,
    },
    include: { tags: { include: { tag: true } } },
  });

  return NextResponse.json(updated);
}
