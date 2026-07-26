import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Create a new draft post immediately and redirect to its edit page
export default async function NewPostPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const post = await prisma.post.create({
    data: {
      title: "Untitled",
      slug: `draft-${Date.now()}`,
      content: JSON.stringify({ type: "doc", content: [] }),
      contentHtml: "",
      status: "DRAFT",
      category: "Technology",
    },
  });

  redirect(`/admin/post/${post.id}`);
}
