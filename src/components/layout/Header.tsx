import Link from "next/link";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

/**
 * Topbar: wordmark on the left, monospace nav on the right, hairline rule under.
 * The masthead/hero lives on the page itself (see the homepage).
 */
export function Header() {
  return (
    <header
      className="w-full flex items-center justify-between gap-6"
      style={{
        borderBottom: "1px solid var(--ink)",
        paddingBottom: 14,
        marginBottom: 48,
      }}
    >
      <Link href="/" style={{ textDecoration: "none" }}>
        <span
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--ink)",
          }}
        >
          The State of Compute
          <span style={{ color: "var(--accent)", fontStyle: "italic", fontWeight: 400 }}>
            .
          </span>
        </span>
      </Link>

      <nav
        className="flex items-center"
        style={{
          gap: 22,
          fontFamily: "var(--font-mono-face)",
          fontSize: 12,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
        }}
      >
        <Link
          href="/"
          className="transition-opacity hover:opacity-100"
          style={{ color: "var(--ink)", textDecoration: "none", opacity: 0.55 }}
        >
          Posts
        </Link>
        <a
          href="/feed.xml"
          className="transition-opacity hover:opacity-100"
          style={{ color: "var(--ink)", textDecoration: "none", opacity: 0.55 }}
        >
          RSS
        </a>
        <ThemeToggle />
      </nav>
    </header>
  );
}
