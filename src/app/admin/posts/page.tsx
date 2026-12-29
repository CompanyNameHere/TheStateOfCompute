import { redirect } from "next/navigation";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { PostsListClient } from "./PostsListClient";

export const metadata = {
  title: "Posts",
  robots: { index: false },
};

export default async function AdminPostsPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const posts = await prisma.post.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      category: true,
      updatedAt: true,
      sortOrder: true,
    },
  });

  async function deletePost(formData: FormData) {
    "use server";
    const actionSession = await auth();
    if (!actionSession) throw new Error("Unauthorized");

    const id = formData.get("id");
    if (typeof id !== "string" || id.length === 0) {
      throw new Error("Invalid post id");
    }

    await prisma.post.delete({ where: { id } });
    revalidatePath("/admin/posts");
    revalidatePath("/admin");
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <h1
          className="font-display text-2xl font-bold"
          style={{ color: "var(--color-text)" }}
        >
          Posts
        </h1>
        <Link
          href="/admin/new"
          className="font-mono text-xs uppercase tracking-wide px-4 py-2 rounded border transition-colors hover:opacity-80"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
            color: "var(--color-text)",
          }}
        >
          + New Post
        </Link>
      </div>

      <PostsListClient posts={posts} deleteAction={deletePost} />
    </div>
  );
}
