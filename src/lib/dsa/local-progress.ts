"use client";

const STARRED_KEY = "tracewise-starred-problems";
const SOLVED_KEY = "tracewise-solved-problems";

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeList(key: string, items: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify([...new Set(items)]));
  } catch {
    // Ignore storage failures
  }
}

export function getStarredProblems(): string[] {
  return readList(STARRED_KEY);
}

export function toggleStarredProblem(problemId: string): string[] {
  const current = readList(STARRED_KEY);
  const next = current.includes(problemId)
    ? current.filter((id) => id !== problemId)
    : [...current, problemId];
  writeList(STARRED_KEY, next);
  return next;
}

export function getSolvedProblems(): string[] {
  return readList(SOLVED_KEY);
}

export function markProblemSolved(problemId: string): void {
  const current = readList(SOLVED_KEY);
  if (!current.includes(problemId)) {
    writeList(SOLVED_KEY, [...current, problemId]);
  }
}
