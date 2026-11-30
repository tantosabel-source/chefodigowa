"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

function readStamp(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStamp(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing can block storage; the visit is still reported.
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const day = new Date().toISOString().slice(0, 10);
    const visitKey = "chefodigowa:visit-day";
    const pageKey = `chefodigowa:view:${pathname}`;
    const countVisit = readStamp(visitKey) !== day;
    const pageViewed = readStamp(pageKey) === day;

    if (!countVisit && pageViewed) return;

    if (countVisit) writeStamp(visitKey, day);
    if (!pageViewed) writeStamp(pageKey, day);

    let slug: string | undefined;
    if (pathname.startsWith("/recipes/")) {
      try {
        slug = decodeURIComponent(pathname.slice("/recipes/".length));
      } catch {
        slug = undefined;
      }
    }

    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, slug, countVisit }),
      keepalive: true,
    }).catch(() => {
      // Analytics must never affect the visitor's experience.
    });
  }, [pathname]);

  return null;
}
