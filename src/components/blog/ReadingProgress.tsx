"use client";
import { useEffect, useRef } from "react";

/** Hairline accent bar pinned to the top of the viewport, tracking scroll depth. */
export function ReadingProgress() {
  const fill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      const ratio = Math.max(0, Math.min(1, doc.scrollTop / Math.max(scrollable, 1)));
      if (fill.current) fill.current.style.transform = `scaleX(${ratio})`;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="read-bar" aria-hidden="true">
      <span ref={fill} style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
