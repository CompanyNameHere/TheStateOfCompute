import type { CSSProperties, ReactNode } from "react";

interface PaperCardProps {
  children: ReactNode;
  /** How many offset sheets peek out behind the top page. */
  sheets?: number;
  /** Pixel offset per sheet. */
  offset?: number;
  /** Subtle tilt in degrees — the top page gets a fraction of this. */
  rotate?: number;
  /** Lift the page on hover. */
  hover?: boolean;
  className?: string;
  style?: CSSProperties;
  cardStyle?: CSSProperties;
}

/**
 * A layered stack of papers: 1–3 offset sheets sitting behind a lifted page.
 * Pure CSS — the hover lift is a `:hover` rule, so this stays a server component.
 */
export function PaperCard({
  children,
  sheets = 2,
  offset = 6,
  rotate = -0.4,
  hover = true,
  className,
  style,
  cardStyle,
}: PaperCardProps) {
  return (
    <div
      className={`paper-stack${className ? ` ${className}` : ""}`}
      data-hover={hover ? "true" : "false"}
      style={{ ...style, ["--rot" as string]: rotate }}
    >
      {Array.from({ length: sheets }).map((_, i) => {
        const n = sheets - i; // furthest sheet first
        const dx = offset * n;
        const dy = offset * n * 0.9;
        const rot = rotate * (n + (i % 2 === 0 ? 1 : -0.4));
        return (
          <div
            key={i}
            aria-hidden="true"
            className="paper-sheet"
            style={{
              background: i === 0 ? "var(--paper-3)" : "var(--paper-2)",
              transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`,
              zIndex: i,
              boxShadow: `0 ${1 + n}px ${3 + n * 2}px rgba(0,0,0,${0.04 + i * 0.02})`,
            }}
          />
        );
      })}
      <div className="paper-card" style={cardStyle}>
        {children}
      </div>
    </div>
  );
}

/** A little folded triangle in the top-right corner of a page. */
export function FoldedCorner({ size = 22 }: { size?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: size,
        height: size,
        pointerEvents: "none",
        zIndex: 2,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <polygon points={`0,0 ${size},0 ${size},${size}`} fill="var(--paper-2)" />
        <polygon points={`${size},0 ${size},${size} 0,0`} fill="rgba(0,0,0,0.06)" />
        <line
          x1={size}
          y1="0"
          x2="0"
          y2={size}
          stroke="rgba(0,0,0,0.12)"
          strokeWidth="0.6"
        />
      </svg>
    </div>
  );
}

/** Striped stand-in for a missing cover image, with a monospace caption. */
export function Placeholder({
  label = "image",
  height = 180,
}: {
  label?: string;
  height?: number;
}) {
  return (
    <div className="paper-placeholder" style={{ height }} aria-hidden="true">
      <span
        className="mono"
        style={{
          background: "var(--paper)",
          padding: "4px 10px",
          border: "1px solid var(--sheet-edge)",
        }}
      >
        [ {label} ]
      </span>
    </div>
  );
}

/** Cover image cropped into the same slot the placeholder occupies. */
export function CoverImage({
  src,
  alt,
  height = 180,
}: {
  src: string;
  alt: string;
  height: number;
}) {
  return (
    <div
      style={{
        height,
        overflow: "hidden",
        borderBottom: "1px solid var(--sheet-edge)",
        background: "var(--paper-2)",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    </div>
  );
}
