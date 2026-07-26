"use client";
import { useState } from "react";
import Link from "next/link";
import { PostCard } from "./PostCard";
import { CategoryChips } from "./CategoryChips";
import { getCategoryByName } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import type { PostListItem } from "@/types/post";

interface PostListProps {
  posts: PostListItem[];
}

const sectionHead: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  fontFamily: "var(--font-mono-face)",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
  color: "var(--ink)",
};

function SectionHead({ label, count }: { label: string; count: number }) {
  return (
    <div style={{ ...sectionHead, marginBottom: 28 }}>
      <span>
        <span style={{ color: "var(--accent)" }}>▸</span>&nbsp;&nbsp;{label}
      </span>
      <span className="mono">
        {count} post{count !== 1 ? "s" : ""}
      </span>
    </div>
  );
}

/** Compact one-line teaser used in the column beside the featured post. */
function MiniPost({ post }: { post: PostListItem }) {
  const cat = getCategoryByName(post.category);
  return (
    <Link
      href={`/post/${post.slug}`}
      data-category={post.category}
      style={{
        display: "block",
        textDecoration: "none",
        paddingBottom: 16,
        borderBottom: "1px dotted var(--rule)",
      }}
    >
      <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
        {cat && (
          <span
            className="pill"
            style={{ color: "var(--cat-text)", borderColor: "var(--cat-border)" }}
          >
            {cat.name}
          </span>
        )}
        <span className="mono">{post.readMinutes} min</span>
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
        {post.title}
      </div>
      <div className="mono" style={{ marginTop: 6 }}>
        {formatDate(post.publishedAt ?? post.createdAt)}
      </div>
    </Link>
  );
}

export function PostList({ posts }: PostListProps) {
  const [active, setActive] = useState<string | null>(null);

  const filtered = active ? posts.filter((p) => p.category === active) : posts;
  const [featured, ...rest] = filtered;
  const categoryCount = new Set(posts.map((p) => p.category)).size;

  return (
    <div>
      {/* Category filter */}
      <div
        className="flex flex-wrap items-center"
        style={{ gap: 8, marginBottom: 40 }}
      >
        <span className="mono" style={{ marginRight: 4 }}>
          filter:
        </span>
        <CategoryChips active={active} onSelect={setActive} />
      </div>

      {filtered.length === 0 ? (
        <p
          className="mono"
          style={{ padding: "40px 0", textAlign: "center", fontSize: 13 }}
        >
          [ {active ? "no posts in this category yet" : "nothing published yet"} ]
        </p>
      ) : (
        <>
          {/* Featured post + side column */}
          <div style={{ marginBottom: 64 }}>
            <SectionHead label="Latest" count={filtered.length} />
            <div className="tsoc-feature-grid">
              <PostCard post={featured} index={0} size="lg" />

              <div
                className="flex flex-col"
                style={{ gap: 28, paddingTop: 4 }}
              >
                <div>
                  <p
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: 20,
                      lineHeight: 1.4,
                      letterSpacing: "-0.01em",
                      fontStyle: "italic",
                      color: "var(--ink-soft)",
                      margin: "0 0 12px",
                      textWrap: "pretty",
                    }}
                  >
                    No schedule, no newsletter — posts arrive when there is something
                    worth saying.
                  </p>
                  <div className="mono">
                    {posts.length} published · {categoryCount} categor
                    {categoryCount === 1 ? "y" : "ies"}
                  </div>
                </div>

                <div className="rule-dash" aria-hidden="true">
                  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
                </div>

                {rest.slice(0, 3).map((p) => (
                  <MiniPost key={p.id} post={p} />
                ))}
              </div>
            </div>
          </div>

          {/* Everything else */}
          {rest.length > 3 && (
            <>
              <SectionHead label="More" count={rest.length - 3} />
              <div className="tsoc-post-grid">
                {rest.slice(3).map((p, i) => (
                  <PostCard key={p.id} post={p} index={i + 1} size="md" />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
