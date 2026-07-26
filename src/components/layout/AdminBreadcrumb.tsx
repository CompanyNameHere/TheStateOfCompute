"use client";
import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  "/admin":           "Dashboard",
  "/admin/posts":     "Posts",
  "/admin/analytics": "Analytics",
  "/admin/new":       "New Post",
};

export function AdminBreadcrumb() {
  const pathname = usePathname();
  const label = pathname.startsWith("/admin/post/")
    ? "Edit Post"
    : (LABELS[pathname] ?? "Admin");

  return (
    <span
      className="font-mono text-xs uppercase tracking-widest"
      style={{ color: "var(--color-muted)" }}
    >
      {label}
    </span>
  );
}
