import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getViewsByDay } from "@/lib/analytics";
import { gcFetch, type GcHitsResponse, type GcRefsResponse, type GcBrowsersResponse } from "@/lib/goatcounter";

export const metadata = {
  title: "Analytics",
  robots: { index: false },
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  const { period = "14" } = await searchParams;
  const days = period === "30" ? 30 : 14;

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setUTCDate(now.getUTCDate() - 30);

  const [topPosts, totalViews, dailyViews, topReferrers] = await Promise.all([
    prisma.pageView.groupBy({
      by: ["slug"],
      where: { userAgent: { not: { contains: "bot" } } },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),

    prisma.pageView.count({
      where: { userAgent: { not: { contains: "bot" } } },
    }),

    getViewsByDay(days),

    prisma.pageView.groupBy({
      by: ["referrer"],
      where: {
        userAgent: { not: { contains: "bot" } },
        viewedAt: { gte: thirtyDaysAgo },
      },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
  ]);

  // GoatCounter optional integration
  const gcSite = process.env.GOATCOUNTER_SITE;
  const gcToken = process.env.GOATCOUNTER_API_TOKEN;
  const gcEnabled = !!(gcSite && gcToken);

  const gcStart = thirtyDaysAgo.toISOString().slice(0, 10);
  const gcEnd = now.toISOString().slice(0, 10);

  const [gcHitsData, gcRefsData, gcBrowsersData] = gcEnabled
    ? await Promise.all([
        gcFetch<GcHitsResponse>(`/stats/hits?start=${gcStart}&end=${gcEnd}&limit=10`),
        gcFetch<GcRefsResponse>(`/stats/toprefs?start=${gcStart}&end=${gcEnd}&limit=10`),
        gcFetch<GcBrowsersResponse>(`/stats/browsers?start=${gcStart}&end=${gcEnd}&limit=10`),
      ])
    : [null, null, null];

  const gcTotalViews = gcHitsData?.total ?? null;

  // Fetch post titles for top slugs
  const slugs = topPosts.map((t) => t.slug);
  const posts = await prisma.post.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true, title: true },
  });
  const titleBySlug = Object.fromEntries(posts.map((p) => [p.slug, p.title]));

  const maxViews = Math.max(...topPosts.map((t) => t._count.id), 1);
  const maxDaily = Math.max(...dailyViews.map((d) => d.count), 1);
  const maxReferrer = Math.max(...topReferrers.map((r) => r._count.id), 1);

  function getReferrerLabel(ref: string | null): string {
    if (!ref) return "Direct / None";
    try {
      return new URL(ref).hostname;
    } catch {
      return ref;
    }
  }

  return (
    <div className="max-w-4xl">
      <h1
        className="font-display text-2xl font-bold mb-8"
        style={{ color: "var(--color-text)" }}
      >
        Analytics
      </h1>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div
          className="rounded border p-6"
          style={{
            backgroundColor: "var(--color-surface)",
            borderColor: "var(--color-border)",
          }}
        >
          <p
            className="font-mono text-xs uppercase tracking-widest mb-1"
            style={{ color: "var(--color-muted)" }}
          >
            Total page views (all time)
          </p>
          <p
            className="font-display text-4xl font-bold"
            style={{ color: "var(--color-text)" }}
          >
            {totalViews.toLocaleString()}
          </p>
        </div>

        {gcEnabled && (
          <div
            className="rounded border p-6"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
            }}
          >
            <p
              className="font-mono text-xs uppercase tracking-widest mb-1"
              style={{ color: "var(--color-muted)" }}
            >
              GoatCounter (30d)
            </p>
            <p
              className="font-display text-4xl font-bold"
              style={{ color: "var(--color-text)" }}
            >
              {gcTotalViews !== null ? gcTotalViews.toLocaleString() : "—"}
            </p>
          </div>
        )}
      </div>

      {/* Daily chart with period toggle */}
      <div
        className="rounded border p-6 mb-8"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <p
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--color-muted)" }}
          >
            Views over time
          </p>
          <div className="flex gap-2">
            {(["14", "30"] as const).map((p) => (
              <Link
                key={p}
                href={`?period=${p}`}
                className="font-mono text-xs px-2 py-1 rounded border transition-colors"
                style={{
                  backgroundColor: period === p ? "var(--color-text)" : "var(--color-bg)",
                  borderColor: "var(--color-border)",
                  color: period === p ? "var(--color-bg)" : "var(--color-muted)",
                }}
              >
                {p}d
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-end gap-1 h-24">
          {dailyViews.map(({ date, count }) => (
            <div key={date} className="flex-1 flex flex-col items-center gap-1 group">
              <div
                className="w-full rounded-sm transition-opacity"
                style={{
                  height: `${Math.max(2, (count / maxDaily) * 88)}px`,
                  backgroundColor: "var(--color-border)",
                  minHeight: "2px",
                }}
                title={`${date}: ${count} views`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2">
          <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}>
            {dailyViews[0]?.date}
          </span>
          <span className="font-mono text-xs" style={{ color: "var(--color-muted)" }}>
            {dailyViews[dailyViews.length - 1]?.date}
          </span>
        </div>
      </div>

      {/* Top posts */}
      <div
        className="rounded border overflow-hidden mb-8"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <p
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--color-muted)" }}
          >
            Top posts
          </p>
        </div>
        {topPosts.length === 0 ? (
          <p
            className="font-mono text-sm px-6 py-8 text-center"
            style={{ color: "var(--color-muted)" }}
          >
            No views recorded yet.
          </p>
        ) : (
          <div className="flex flex-col">
            {topPosts.map(({ slug, _count }) => (
              <div
                key={slug}
                className="px-6 py-4 border-b last:border-b-0"
                style={{ borderColor: "var(--color-border)" }}
              >
                <div className="flex items-center justify-between mb-2">
                  <Link
                    href={`/post/${slug}`}
                    target="_blank"
                    className="font-body text-sm hover:underline"
                    style={{ color: "var(--color-text)" }}
                  >
                    {titleBySlug[slug] || slug}
                  </Link>
                  <span
                    className="font-mono text-xs ml-4 flex-shrink-0"
                    style={{ color: "var(--color-secondary)" }}
                  >
                    {_count.id.toLocaleString()} views
                  </span>
                </div>
                <div
                  className="h-1 rounded-full"
                  style={{ backgroundColor: "var(--color-border)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(_count.id / maxViews) * 100}%`,
                      backgroundColor: "var(--color-secondary)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top referrers (DB) */}
      <div
        className="rounded border overflow-hidden"
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <p
            className="font-mono text-xs uppercase tracking-widest"
            style={{ color: "var(--color-muted)" }}
          >
            Top referrers (30d)
          </p>
        </div>
        {topReferrers.length === 0 ? (
          <p
            className="font-mono text-sm px-6 py-8 text-center"
            style={{ color: "var(--color-muted)" }}
          >
            No referrer data yet.
          </p>
        ) : (
          <div className="flex flex-col">
            {topReferrers.map(({ referrer, _count }) => (
              <div
                key={referrer ?? "direct"}
                className="px-6 py-4 border-b last:border-b-0"
                style={{ borderColor: "var(--color-border)" }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="font-mono text-sm"
                    style={{ color: "var(--color-text)" }}
                  >
                    {getReferrerLabel(referrer)}
                  </span>
                  <span
                    className="font-mono text-xs ml-4 flex-shrink-0"
                    style={{ color: "var(--color-secondary)" }}
                  >
                    {_count.id.toLocaleString()}
                  </span>
                </div>
                <div
                  className="h-1 rounded-full"
                  style={{ backgroundColor: "var(--color-border)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(_count.id / maxReferrer) * 100}%`,
                      backgroundColor: "var(--color-border)",
                      opacity: 0.6,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── GoatCounter sections ── */}
      {gcEnabled && (
        <>
          {/* GoatCounter — Top Pages */}
          {gcHitsData && gcHitsData.hits.length > 0 && (
            <div
              className="rounded border overflow-hidden mt-8"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <p
                  className="font-mono text-xs uppercase tracking-widest"
                  style={{ color: "var(--color-muted)" }}
                >
                  GoatCounter — Top Pages (30d)
                </p>
              </div>
              <div className="flex flex-col">
                {gcHitsData.hits.map((hit) => {
                  const pct = (hit.count / Math.max(gcHitsData.hits[0].count, 1)) * 100;
                  return (
                    <div
                      key={hit.path}
                      className="px-6 py-4 border-b last:border-b-0"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm" style={{ color: "var(--color-text)" }}>
                          {hit.path}
                        </span>
                        <span className="font-mono text-xs ml-4 flex-shrink-0" style={{ color: "var(--color-secondary)" }}>
                          {hit.count.toLocaleString()}{" "}
                          <span style={{ color: "var(--color-muted)" }}>
                            / {hit.count_unique.toLocaleString()} unique
                          </span>
                        </span>
                      </div>
                      <div className="h-1 rounded-full" style={{ backgroundColor: "var(--color-border)" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: "var(--color-secondary)" }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GoatCounter — Referrers */}
          {gcRefsData && gcRefsData.refs.length > 0 && (
            <div
              className="rounded border overflow-hidden mt-8"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <p
                  className="font-mono text-xs uppercase tracking-widest"
                  style={{ color: "var(--color-muted)" }}
                >
                  GoatCounter — Referrers (30d)
                </p>
              </div>
              <div className="flex flex-col">
                {gcRefsData.refs.map((ref) => {
                  const pct = (ref.count / Math.max(gcRefsData.refs[0].count, 1)) * 100;
                  return (
                    <div
                      key={ref.name}
                      className="px-6 py-4 border-b last:border-b-0"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm" style={{ color: "var(--color-text)" }}>
                          {ref.name || "Direct / None"}
                        </span>
                        <span className="font-mono text-xs ml-4 flex-shrink-0" style={{ color: "var(--color-secondary)" }}>
                          {ref.count.toLocaleString()}{" "}
                          <span style={{ color: "var(--color-muted)" }}>
                            / {ref.count_unique.toLocaleString()} unique
                          </span>
                        </span>
                      </div>
                      <div className="h-1 rounded-full" style={{ backgroundColor: "var(--color-border)" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: "var(--color-border)", opacity: 0.7 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GoatCounter — Browsers */}
          {gcBrowsersData && gcBrowsersData.browsers.length > 0 && (
            <div
              className="rounded border overflow-hidden mt-8"
              style={{
                backgroundColor: "var(--color-surface)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
                <p
                  className="font-mono text-xs uppercase tracking-widest"
                  style={{ color: "var(--color-muted)" }}
                >
                  GoatCounter — Browsers (30d)
                </p>
              </div>
              <div className="flex flex-col">
                {gcBrowsersData.browsers.map((b) => {
                  const pct = gcBrowsersData.total > 0 ? (b.count / gcBrowsersData.total) * 100 : 0;
                  return (
                    <div
                      key={b.name}
                      className="px-6 py-4 border-b last:border-b-0"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm" style={{ color: "var(--color-text)" }}>
                          {b.name || "Unknown"}
                        </span>
                        <span className="font-mono text-xs ml-4 flex-shrink-0" style={{ color: "var(--color-secondary)" }}>
                          {pct.toFixed(1)}%{" "}
                          <span style={{ color: "var(--color-muted)" }}>
                            ({b.count.toLocaleString()})
                          </span>
                        </span>
                      </div>
                      <div className="h-1 rounded-full" style={{ backgroundColor: "var(--color-border)" }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: "var(--color-secondary)", opacity: 0.5 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
