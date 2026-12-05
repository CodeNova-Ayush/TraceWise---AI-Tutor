"use client";

import { useEffect, useState } from "react";

export const chapters = ["Definition", "Search procedure", "Algorithm properties"] as const;
export function useReadingProgress() {
  const [read, setRead] = useState<string[]>([]);
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem("tracewise-card-sections") || "[]");
      if (Array.isArray(stored)) setRead(chapters.filter(chapter => stored.includes(chapter)));
    } catch { /* Reading remains available without browser storage. */ }
  }, []);
  function toggle(chapter: string) {
    const next = read.includes(chapter) ? read.filter(value => value !== chapter) : [...read, chapter];
    setRead(next);
    try { sessionStorage.setItem("tracewise-card-sections", JSON.stringify(next)); } catch { /* In-memory only. */ }
  }
  return { read, toggle };
}
