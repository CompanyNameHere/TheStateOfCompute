import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PostList } from "@/components/blog/PostList";
import { readingTime } from "@/lib/format";
import type { PostListItem } from "@/types/post";

// Posts are managed at runtime through the CMS. Never bake the post list into
// the build (Docker builds against an intentionally empty temporary database).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rows = await prisma.post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      status: true,
      publishedAt: true,
      createdAt: true,
      category: true,
      ogImage: true,
      contentHtml: true,
    },
  });

  // Derive read time here so the article HTML never crosses to the client.
  const posts: PostListItem[] = rows.map(({ contentHtml, ...post }) => ({
    ...post,
    readMinutes: readingTime(contentHtml),
  }));

  return (
    <div className="tsoc-shell">
      <Header />

      {/* Hero */}
      <div
        style={{
          marginBottom: 56,
          paddingBottom: 48,
          borderBottom: "1px dashed var(--rule)",
        }}
      >
        <div className="mono" style={{ letterSpacing: "0.12em", marginBottom: 16 }}>
          a journal on technology, culture &amp; philosophy
        </div>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(52px, 6.5vw, 96px)",
            lineHeight: 0.96,
            letterSpacing: "-0.03em",
            fontWeight: 500,
            margin: "0 0 20px",
            textWrap: "balance",
            color: "var(--ink)",
          }}
        >
          Written by
          <br />
          <span style={{ fontStyle: "italic", color: "var(--ink-soft)", fontWeight: 400 }}>
            humans
          </span>
          <span className="caret" />
        </h1>
        <p
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: 18,
            lineHeight: 1.5,
            color: "var(--ink-soft)",
            margin: 0,
            maxWidth: 520,
            textWrap: "pretty",
          }}
        >
          Occasional writing on the machines we build, the culture that grows around
          them, and the small decisions that add up to something.
        </p>
      </div>

      <PostList posts={posts} />

      <Footer />
    </div>
  );
}
