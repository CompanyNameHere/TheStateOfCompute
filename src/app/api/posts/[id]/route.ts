import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug, ensureUniqueSlug } from "@/lib/slug-server";
import { renderTiptapContent } from "@/lib/tiptap-html";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const post = await prisma.post.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } } },
  });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(post);
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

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
    const tagNames: string[] = Array.isArray(body.tags)
      ? body.tags
      : body.tags.split(",").map((t: string) => t.trim()).filter(Boolean);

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
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : post.scheduledAt,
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

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.post.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
