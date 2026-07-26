"use client";
import { useEffect } from "react";

export function PageViewRecorder({ slug }: { slug: string }) {
  useEffect(() => {
    fetch("/api/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, referrer: document.referrer }),
    }).catch(() => {}); // fire-and-forget
  }, [slug]);

  return null;
}
