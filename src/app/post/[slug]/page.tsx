import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { PageViewRecorder } from "@/components/blog/PageViewRecorder";
import { PaperCard, Placeholder } from "@/components/ui/PaperCard";
import { Arrow } from "@/components/ui/Icons";
import { getCategoryByName } from "@/lib/categories";
import { formatDate, readingTime } from "@/lib/format";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://thestateofcompute.com";

type PageParams = { params: Promise<{ slug: string }> };

// Published content is editable at runtime. Rendering on demand prevents a
// build-time snapshot from hiding later edits or newly published posts.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.post.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
  if (!post) return {};

  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || "";
  const image = post.ogImage || `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/post/${slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/post/${slug}`,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

const endBar: React.CSSProperties = {
  marginTop: 80,
  paddingTop: 20,
  borderTop: "1px solid var(--ink)",
  display: "flex",
  justifyContent: "space-between",
  gap: 24,
  fontFamily: "var(--font-mono-face)",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "var(--ink-mute)",
};

export default async function ArticlePage({ params }: PageParams) {
  const { slug } = await params;

  const post = await prisma.post.findUnique({
    where: { slug },
    include: { tags: { include: { tag: true } } },
  });

  if (!post || post.status !== "PUBLISHED") notFound();

  // Adjacent posts for prev/next, plus same-category reading suggestions
  const [prev, next, related] = await Promise.all([
    // `id: { not }` matters: through the SQLite adapter a DateTime `lt`/`gt`
    // also matches the exact same timestamp, so the post can match itself.
    prisma.post.findFirst({
      where: {
        status: "PUBLISHED",
        id: { not: post.id },
        publishedAt: { lte: post.publishedAt! },
      },
      orderBy: { publishedAt: "desc" },
      select: { title: true, slug: true },
    }),
    prisma.post.findFirst({
      where: {
        status: "PUBLISHED",
        id: { not: post.id },
        publishedAt: { gte: post.publishedAt! },
      },
      orderBy: { publishedAt: "asc" },
      select: { title: true, slug: true },
    }),
    prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        category: post.category,
        id: { not: post.id },
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        publishedAt: true,
        createdAt: true,
        contentHtml: true,
      },
    }),
  ]);

  const cat = getCategoryByName(post.category);
  const mins = readingTime(post.contentHtml);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || post.metaDescription || "",
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Person", name: "Joost van Tiggelen" },
    publisher: {
      "@type": "Organization",
      name: "The State of Compute",
      url: SITE_URL,
    },
    url: `${SITE_URL}/post/${slug}`,
    image: post.ogImage || `${SITE_URL}/og-default.png`,
    keywords: post.tags.map((t) => t.tag.name).join(", "),
  };
  // JSON.stringify does not escape HTML script end tags. Escaping "<" keeps
  // author-controlled fields inside the JSON-LD data block.
  const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <div className="tsoc-shell tsoc-shell--article" data-category={post.category}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />

      <ReadingProgress />
      <Header />

      {/* Breadcrumb */}
      <div
        className="flex items-center justify-between"
        style={{
          paddingBottom: 16,
          marginBottom: 28,
          borderBottom: "1px dashed var(--rule)",
          fontFamily: "var(--font-mono-face)",
          fontSize: 12,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "var(--ink-mute)",
          gap: 16,
        }}
      >
        <Link
          href="/"
          className="flex items-center hover:opacity-70 transition-opacity"
          style={{ gap: 10, color: "inherit", textDecoration: "none" }}
        >
          <Arrow style={{ transform: "rotate(180deg)" }} />
          All posts
        </Link>
        {cat && <span style={{ color: "var(--cat-text)" }}>[{cat.name}]</span>}
      </div>

      {/* The page itself */}
      <PaperCard sheets={3} offset={10} rotate={-0.3} hover={false}>
        <article style={{ padding: "clamp(28px, 5vw, 64px) clamp(22px, 6vw, 72px) 72px" }}>
          <div
            className="mono flex items-baseline justify-between"
            style={{ letterSpacing: "0.12em", marginBottom: 32, gap: 16 }}
          >
            <time dateTime={post.publishedAt?.toISOString()}>
              {formatDate(post.publishedAt)}
            </time>
            <span>{mins} min read</span>
          </div>

          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(36px, 4.8vw, 68px)",
              lineHeight: 1.02,
              letterSpacing: "-0.025em",
              fontWeight: 500,
              margin: "0 0 20px",
              textWrap: "balance",
              color: "var(--ink)",
            }}
          >
            {post.title}
          </h1>

          {post.excerpt && (
            <p
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: 20,
                lineHeight: 1.45,
                fontStyle: "italic",
                fontWeight: 300,
                color: "var(--ink-soft)",
                margin: "0 0 32px",
                textWrap: "pretty",
              }}
            >
              {post.excerpt}
            </p>
          )}

          {/* Category + tags rail */}
          <div
            className="flex flex-wrap items-center"
            style={{
              gap: 8,
              padding: "16px 0",
              borderTop: "1px solid var(--rule)",
              borderBottom: "1px solid var(--rule)",
              marginBottom: 36,
            }}
          >
            {cat && (
              <span
                className="pill"
                style={{ color: "var(--cat-text)", borderColor: "var(--cat-border)" }}
              >
                {cat.name}
              </span>
            )}
            {post.tags.map(({ tag }) => (
              <span key={tag.id} className="mono">
                #{tag.name}
              </span>
            ))}
          </div>

          {/* Lead image */}
          <div style={{ margin: "0 0 36px" }}>
            {post.ogImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.ogImage}
                alt={post.title}
                style={{
                  width: "100%",
                  display: "block",
                  border: "1px solid var(--rule)",
                }}
              />
            ) : (
              <Placeholder label={post.category} height={280} />
            )}
          </div>

          <ArticleBody html={post.contentHtml || ""} />
        </article>
      </PaperCard>

      {/* More to read */}
      {related.length > 0 && (
        <section style={{ marginTop: 60 }}>
          <div
            className="flex items-baseline justify-between"
            style={{
              marginBottom: 20,
              paddingBottom: 10,
              borderBottom: "1px dashed var(--rule)",
              fontFamily: "var(--font-mono-face)",
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              color: "var(--ink)",
            }}
          >
            <span>
              <span style={{ color: "var(--accent)" }}>▸</span>&nbsp;&nbsp;More to read
            </span>
            <span className="mono">
              {related.length} post{related.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="tsoc-related-grid">
            {related.map((p, i) => (
              <Link
                key={p.id}
                href={`/post/${p.slug}`}
                data-category={p.category}
                style={{ display: "block", textDecoration: "none" }}
              >
                <PaperCard sheets={1} offset={4} rotate={i % 2 === 0 ? -0.4 : 0.3}>
                  <div style={{ padding: "16px 18px 14px" }}>
                    <div
                      className="mono flex items-center justify-between"
                      style={{ marginBottom: 10, gap: 10 }}
                    >
                      <span style={{ color: "var(--cat-text)" }}>{p.category}</span>
                      <span>{readingTime(p.contentHtml)} min</span>
                    </div>
                    <div
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: 18,
                        lineHeight: 1.2,
                        letterSpacing: "-0.01em",
                        textWrap: "balance",
                        color: "var(--ink)",
                      }}
                    >
                      {p.title}
                    </div>
                    <div
                      className="mono"
                      style={{
                        marginTop: 14,
                        paddingTop: 10,
                        borderTop: "1px solid var(--rule)",
                      }}
                    >
                      {formatDate(p.publishedAt ?? p.createdAt)}
                    </div>
                  </div>
                </PaperCard>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Prev / next */}
      <nav style={endBar}>
        {prev ? (
          <Link
            href={`/post/${prev.slug}`}
            className="hover:opacity-70 transition-opacity"
            style={{ color: "inherit", textDecoration: "none", maxWidth: "45%" }}
          >
            ← {prev.title}
          </Link>
        ) : (
          <Link
            href="/"
            className="hover:opacity-70 transition-opacity"
            style={{ color: "inherit", textDecoration: "none" }}
          >
            ← all posts
          </Link>
        )}
        {next ? (
          <Link
            href={`/post/${next.slug}`}
            className="hover:opacity-70 transition-opacity"
            style={{
              color: "inherit",
              textDecoration: "none",
              textAlign: "right",
              maxWidth: "45%",
            }}
          >
            {next.title} →
          </Link>
        ) : (
          <span>end of post</span>
        )}
      </nav>

      <PageViewRecorder slug={slug} />
      <Footer />
    </div>
  );
}
