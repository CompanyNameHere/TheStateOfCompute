"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const navItems = [
  { href: "/admin",            label: "Dashboard", exact: true  },
  { href: "/admin/posts",      label: "Posts",     exact: false },
  { href: "/admin/analytics",  label: "Analytics", exact: false },
  { href: "/admin/settings",   label: "Settings",  exact: false },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="w-48 flex-shrink-0 flex flex-col py-8 px-4 border-r"
      style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}
    >
      {/* Site name */}
      <div className="mb-8">
        <Link href="/" className="block hover:opacity-70 transition-opacity">
          <p className="font-mono text-xs uppercase tracking-widest" style={{ color: "var(--color-muted)" }}>
            The State of Compute
          </p>
        </Link>
        <p className="font-mono text-xs mt-1" style={{ color: "var(--color-muted)" }}>
          Admin
        </p>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 flex-1">
        {navItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="font-mono text-sm px-3 py-2 rounded transition-colors"
              style={{
                backgroundColor: isActive ? "var(--color-bg)" : "transparent",
                color: isActive ? "var(--color-text)" : "var(--color-secondary)",
                borderLeft: isActive ? "2px solid var(--color-border)" : "2px solid transparent",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <button
        onClick={() => signOut({ callbackUrl: "/" })}
        className="font-mono text-xs uppercase tracking-wide mt-8 text-left px-3 py-2 hover:opacity-70 transition-opacity cursor-pointer"
        style={{ color: "var(--color-muted)" }}
      >
        Sign out
      </button>
    </aside>
  );
}
