import { prisma } from "@/lib/prisma";

export async function getViewsByDay(
  days: number
): Promise<{ date: string; count: number }[]> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const views = await prisma.pageView.findMany({
    where: {
      viewedAt: { gte: since },
      userAgent: { not: { contains: "bot" } },
    },
    select: { viewedAt: true },
    orderBy: { viewedAt: "asc" },
  });

  const counts: Record<string, number> = {};
  for (const v of views) {
    const key = v.viewedAt.toISOString().slice(0, 10);
    counts[key] = (counts[key] || 0) + 1;
  }

  const result: { date: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: counts[key] || 0 });
  }
  return result;
}
