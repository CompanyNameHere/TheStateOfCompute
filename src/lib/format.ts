/** Shared display formatters for the public blog. */

/** "12 Mar 2026" — matches the monospace meta rows. */
export function formatDate(date: Date | string | null): string {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Minutes to read, at 200 wpm. Accepts raw HTML. */
export function readingTime(html: string | null): number {
  const words = (html || "")
    .replace(/<[^>]+>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
