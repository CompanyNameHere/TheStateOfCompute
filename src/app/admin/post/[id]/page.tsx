import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PostEditorPage } from "@/components/editor/PostEditorPage";
import type { PostMeta } from "@/components/editor/MetaSidebar";

type PageParams = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageParams) {
  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id }, select: { title: true } });
  return {
    title: post ? `Edit: ${post.title}` : "Edit Post",
    robots: { index: false },
  };
}

export default async function EditPostPage({ params }: PageParams) {
  const session = await auth();
  if (!session) redirect("/login");

  const { id } = await params;
  const post = await prisma.post.findUnique({
    where: { id },
    include: { tags: { include: { tag: true } } },
  });

  if (!post) notFound();

  const initialMeta: PostMeta = {
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt || "",
    category: post.category,
    tags: post.tags.map((t) => t.tag.name).join(", "),
    status: post.status as "DRAFT" | "PUBLISHED" | "SCHEDULED",
    // Kept absolute here; PostEditorPage converts it to the browser's timezone
    // after hydration for the datetime-local control.
    scheduledAt: post.scheduledAt?.toISOString() ?? "",
    metaTitle: post.metaTitle || "",
    metaDescription: post.metaDescription || "",
    ogImage: post.ogImage || "",
  };

  return (
    <div
      className="flex flex-col"
      style={{
        height: "calc(100vh - 57px)", // subtract top bar height
        overflow: "hidden",
      }}
    >
      <PostEditorPage
        postId={post.id}
        initialContent={post.content}
        initialMeta={initialMeta}
      />
    </div>
  );
}
