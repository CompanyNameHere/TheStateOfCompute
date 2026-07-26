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

export function Dot({ style }: { style?: CSSProperties }) {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" style={style} aria-hidden="true">
      <circle cx="4" cy="4" r="2" fill="currentColor" />
    </svg>
  );
}

/** Old-skool window corner mark. */
export function Corner({ style }: { style?: CSSProperties }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
    >
      <path d="M0 2h2V0M8 0v2h2M0 8h2v2M8 10v-2h2" />
    </svg>
  );
}
