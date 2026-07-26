import Link from "next/link";
import { PaperCard } from "@/components/ui/PaperCard";

export const metadata = {
  title: "404 — Page not found",
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-24">
      <div style={{ width: "100%", maxWidth: 440, position: "relative", zIndex: 2 }}>
        <PaperCard sheets={2} offset={7} rotate={-0.5} hover={false}>
          <div style={{ padding: "40px 36px 32px", textAlign: "center" }}>
            <p className="mono" style={{ marginBottom: 24 }}>
              The State of Compute
            </p>

            <p
              className="mono"
              style={{ color: "var(--accent)", fontSize: 13, marginBottom: 8 }}
            >
              [ 404 ]
            </p>
            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: 32,
                fontWeight: 500,
                letterSpacing: "-0.02em",
                margin: "0 0 28px",
                color: "var(--ink)",
              }}
            >
              Page not found
              <span className="caret" />
            </h1>

            <div
              className="rule-dash"
              aria-hidden="true"
              style={{ marginBottom: 24 }}
            >
              ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            </div>

            <Link
              href="/"
              className="mono hover:opacity-70 transition-opacity"
              style={{ textDecoration: "none" }}
            >
              ← back to all posts
            </Link>
          </div>
        </PaperCard>
      </div>
    </div>
  );
}
