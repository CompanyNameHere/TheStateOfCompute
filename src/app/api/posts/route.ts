import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug, ensureUniqueSlug } from "@/lib/slug-server";
import { renderTiptapContent } from "@/lib/tiptap-html";

export async function GET() {
  const session = await auth();
  const isAuthor = !!session;

  const posts = await prisma.post.findMany({
    where: isAuthor ? undefined : { status: "PUBLISHED" },
    include: { tags: { include: { tag: true } } },
    orderBy: { publishedAt: "desc" },
  });

  return NextResponse.json(posts);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { title = "Untitled", category = "Technology" } = body;

  const baseSlug = generateSlug(title) || `post-${Date.now()}`;
  const slug = await ensureUniqueSlug(baseSlug);

  const post = await prisma.post.create({
    data: {
      title,
      slug,
      category,
      content: JSON.stringify({ type: "doc", content: [] }),
      contentHtml: "",
      status: "DRAFT",
    },
  });

  return NextResponse.json(post, { status: 201 });
}
