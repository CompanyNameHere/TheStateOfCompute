import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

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
