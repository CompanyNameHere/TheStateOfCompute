import Link from "next/link";
import { PaperCard, FoldedCorner, Placeholder, CoverImage } from "@/components/ui/PaperCard";
import { Arrow } from "@/components/ui/Icons";
import { getCategoryByName } from "@/lib/categories";
import { formatDate } from "@/lib/format";
import type { PostListItem } from "@/types/post";

type CardSize = "lg" | "md";

interface PostCardProps {
  post: PostListItem;
  /** Drives the per-card tilt so a grid never looks machine-stacked. */
  index?: number;
  size?: CardSize;
}

/** Subtle per-card tilts, cycled by index. */
const ROTATIONS = [-0.5, 0.4, -0.3, 0.5, -0.4, 0.3, -0.6, 0.2];

const SIZES: Record<
  CardSize,
  { title: number; cover: number; sheets: number; pad: string; offset: number }
> = {
  lg: { title: 36, cover: 280, sheets: 3, pad: "26px 30px 22px", offset: 8 },
  md: { title: 24, cover: 180, sheets: 2, pad: "20px 22px 16px", offset: 5 },
};

export function PostCard({ post, index = 0, size = "md" }: PostCardProps) {
  const cat = getCategoryByName(post.category);
  const s = SIZES[size];
  const rotate = ROTATIONS[index % ROTATIONS.length];

  return (
    <Link
      href={`/post/${post.slug}`}
      aria-label={post.title}
      data-category={post.category}
      style={{ display: "block", height: "100%", textDecoration: "none" }}
    >
      <PaperCard
        sheets={s.sheets}
        offset={s.offset}
        rotate={rotate}
        style={{ height: "100%" }}
        cardStyle={{ height: "100%", display: "flex", flexDirection: "column" }}
      >
        <FoldedCorner size={16} />

        {post.ogImage ? (
          <CoverImage src={post.ogImage} alt={post.title} height={s.cover} />
        ) : (
          <Placeholder label={post.category} height={s.cover} />
        )}

        <div
          style={{
            padding: s.pad,
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: 12, gap: 12 }}
          >
            {cat && (
              <span
                className="pill"
                style={{ color: "var(--cat-text)", borderColor: "var(--cat-border)" }}
              >
                {cat.name}
              </span>
            )}
            <time className="mono" style={{ marginLeft: "auto" }}>
              {formatDate(post.publishedAt ?? post.createdAt)}
            </time>
          </div>

          <h3
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: s.title,
              fontWeight: 500,
              lineHeight: 1.1,
              letterSpacing: "-0.015em",
              margin: "0 0 10px",
              textWrap: "balance",
              color: "var(--ink)",
            }}
          >
            {post.title}
          </h3>

          {post.excerpt && (
            <p
              className="line-clamp-3"
              style={{
                margin: 0,
                fontSize: 15,
                lineHeight: 1.5,
                color: "var(--ink-soft)",
                textWrap: "pretty",
              }}
            >
              {post.excerpt}
            </p>
          )}

          <div
            className="mono flex items-center justify-between"
            style={{
              marginTop: "auto",
              paddingTop: 12,
              borderTop: "1px solid var(--rule)",
              letterSpacing: "0.08em",
            }}
          >
            <span style={{ color: "var(--accent)" }}>▸ Read</span>
            <span className="flex items-center" style={{ gap: 6 }}>
              {post.readMinutes} min
              <Arrow />
            </span>
          </div>
        </div>
      </PaperCard>
    </Link>
  );
}
