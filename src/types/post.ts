export type { Post, Tag, PostStatus } from "@/generated/prisma/client";

export interface PostWithTags {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  contentHtml: string | null;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED";
  scheduledAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  category: string;
  metaTitle: string | null;
  metaDescription: string | null;
  ogImage: string | null;
  tags: { tag: { id: string; name: string } }[];
}

export type PostSummary = Pick<
  PostWithTags,
  "id" | "title" | "slug" | "excerpt" | "status" | "publishedAt" | "createdAt" | "category" | "ogImage"
>;

/** A summary plus the derived fields the public post cards render. */
export type PostListItem = PostSummary & { readMinutes: number };
