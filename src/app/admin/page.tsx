import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getViewsByDay } from "@/lib/analytics";

function formatDate(d: Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const STATUS_STYLES: Record<string, { bg: string; border: string; color: string }> = {
  DRAFT:     { bg: "#FFF8E8", border: "#D4C060", color: "#6B5000" },
  PUBLISHED: { bg: "#EAF5EA", border: "#70A870", color: "#2A5A2A" },
  SCHEDULED: { bg: "#E8F0F5", border: "#9BB8CC", color: "#3A6078" },
};

export default async function AdminDashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const [totalPosts, publishedCount, draftCount, totalViews, latestPosts, sparkline] =
    await Promise.all([
      prisma.post.count(),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.pageView.count({
        where: { userAgent: { not: { contains: "bot" } } },
      }),
      prisma.post.findMany({
        take: 3,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
          _count: { select: { pageViews: true } },
        },
      }),
      getViewsByDay(7),
    ]);

  const maxDaily = Math.max(...sparkline.map((d) => d.count), 1);

  const statCards = [
    { label: "Total Posts",  value: totalPosts     },
    { label: "Published",    value: publishedCount  },
    { label: "Drafts",       value: draftCount      },
    { label: "Total Views",  value: totalViews      },
  ];

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1
          className="font-display text-2xl font-bold"
          style={{ color: "var(--color-text)" }}
        >
          Dashboard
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

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value }) => (
          <div
            key={label}
            className="rounded border p-5"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
            }}
          >
            <p
              className="font-mono text-xs uppercase tracking-widest mb-1"
              style={{ color: "var(--color-muted)" }}
            >
              {label}
            </p>
            <p
              className="font-display text-3xl font-bold"
              style={{ color: "var(--color-text)" }}
            >
              {value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* 7-day sparkline */}
      <div
        className="rounded border p-5 mb-8"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <p
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--color-muted)" }}
          >
            Last 7 days
          </p>
          <Link
            href="/admin/analytics"
            className="font-mono text-xs hover:underline"
            style={{ color: "var(--color-secondary)" }}
          >
            Full analytics →
          </Link>
        </div>
        <div className="flex items-end gap-1.5 h-12">
          {sparkline.map(({ date, count }) => (
            <div
              key={date}
              className="flex-1 rounded-sm"
              style={{
                height: `${Math.max(4, (count / maxDaily) * 48)}px`,
                backgroundColor: "var(--color-border)",
                minHeight: "4px",
              }}
              title={`${date}: ${count} views`}
            />
          ))}
        </div>
        <div className="flex justify-between mt-2">
          <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}>
            {sparkline[0]?.date}
          </span>
          <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}>
            {sparkline[sparkline.length - 1]?.date}
          </span>
        </div>
      </div>

      {/* Recent posts */}
      <div
        className="rounded border overflow-hidden"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
        }}
      >
        <div
          className="px-5 py-3 border-b flex items-center justify-between"
          style={{ borderColor: "var(--color-border)" }}
        >
          <p
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--color-muted)" }}
          >
            Recent Posts
          </p>
          <Link
            href="/admin/posts"
            className="font-mono text-xs hover:underline"
            style={{ color: "var(--color-secondary)" }}
          >
            All posts →
          </Link>
        </div>

        {latestPosts.length === 0 ? (
          <p
            className="font-mono text-sm px-5 py-8 text-center"
            style={{ color: "var(--color-muted)" }}
          >
            No posts yet.{" "}
            <Link
              href="/admin/new"
              style={{ color: "var(--color-secondary)" }}
              className="underline"
            >
              Create your first post →
            </Link>
          </p>
        ) : (
          <div>
            {latestPosts.map((post) => {
              const s = STATUS_STYLES[post.status] ?? STATUS_STYLES.DRAFT;
              return (
                <div
                  key={post.id}
                  className="px-5 py-4 border-b last:border-b-0 flex items-center justify-between gap-4"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <Link
                    href={`/admin/post/${post.id}`}
                    className="font-body text-sm hover:underline flex-1 min-w-0 truncate"
                    style={{ color: "var(--color-text)" }}
                  >
                    {post.title}
                  </Link>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span
                      className="font-mono text-xs"
                      style={{ color: "var(--color-muted)" }}
                    >
                      {post._count.pageViews.toLocaleString()} views
                    </span>
                    <span
                      className="font-mono text-xs px-2 py-0.5 rounded border"
                      style={{
                        backgroundColor: s.bg,
                        borderColor: s.border,
                        color: s.color,
                      }}
                    >
                      {post.status}
                    </span>
                    <span
                      className="font-mono text-xs"
                      style={{ color: "var(--color-muted)" }}
                    >
                      {formatDate(post.updatedAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
