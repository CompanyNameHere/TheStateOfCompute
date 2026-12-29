import type { CSSProperties } from "react";

/** Tiny line glyphs — simple shapes and arrows, no SVG scenes. */

export function Arrow({ style }: { style?: CSSProperties }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
    >
      <path d="M2 7h10M8 3l4 4-4 4" />
    </svg>
  );
}
