"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type GoatCounter = {
  count?: (vars?: {
    path?: string;
    title?: string;
    referrer?: string;
  }) => void;
};

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

const SCRIPT_ID = "goatcounter";
const SCRIPT_SRC = "https://gc.zgo.at/count.js";

function isPublicPath(pathname: string): boolean {
  return pathname !== "/login" && !pathname.startsWith("/admin");
}

/**
 * Load GoatCounter only on public pages and count App Router navigations.
 * Disabling the automatic count lets us use the same path handling for the
 * initial load and for client-side navigations.
 */
export function GoatCounterTracker({ site }: { site: string }) {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const sentPathRef = useRef<string | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (!site || !pathname || !isPublicPath(pathname)) return;

    const sendCurrentPage = (): boolean => {
      const currentPath = pathnameRef.current;
      if (!currentPath || !isPublicPath(currentPath)) return true;

      const goatcounter = window.goatcounter;
      if (!goatcounter?.count) return false;
      if (sentPathRef.current === currentPath) return true;

      goatcounter.count({
        path: currentPath,
        title: document.title,
        referrer: document.referrer,
      });
      sentPathRef.current = currentPath;
      return true;
    };

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = SCRIPT_SRC;
      script.setAttribute("data-goatcounter", `https://${site}.goatcounter.com/count`);
      script.setAttribute("data-goatcounter-settings", '{"no_onload":true}');
      document.head.appendChild(script);
    }

    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (sendCurrentPage() || attempts >= 50) window.clearInterval(timer);
    }, 100);

    return () => window.clearInterval(timer);
  }, [pathname, site]);

  return null;
}
