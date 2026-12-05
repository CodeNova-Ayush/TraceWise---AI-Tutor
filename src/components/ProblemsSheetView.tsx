"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Play, Search, Sparkles, Star } from "lucide-react";
import {
  DSA_PATTERN_LIST,
  DSA_PROBLEM_CATALOG,
} from "@/lib/dsa/problems.public";
import {
  getSolvedProblems,
  getStarredProblems,
  toggleStarredProblem,
} from "@/lib/dsa/local-progress";
import { SiteHeader } from "@/components/SiteHeader";
import type { DsaPatternId, ProblemDifficulty } from "@/types/tutoring";

export function ProblemsSheetView() {
  const [selectedPattern, setSelectedPattern] = useState<DsaPatternId | "All">("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<ProblemDifficulty | "All">("All");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [query, setQuery] = useState("");
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  useEffect(() => {
    setStarredIds(getStarredProblems());
    setSolvedIds(getSolvedProblems());
  }, []);

  const filtered = DSA_PROBLEM_CATALOG.filter((p) => {
    if (selectedPattern !== "All" && p.pattern !== selectedPattern) return false;
    if (selectedDifficulty !== "All" && p.difficulty !== selectedDifficulty) return false;
    if (onlyStarred && !starredIds.includes(p.id)) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.pattern.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStar = (id: string) => {
    setStarredIds(toggleStarredProblem(id));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-workspace" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {/* Sheet Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: "var(--border-strong)" }}>
          <div>
            <span className="rt-kicker">[03 // DSA PATTERN CURRICULUM SHEET]</span>
            <h1
              className="font-sans text-3xl font-extrabold uppercase tracking-tight sm:text-4xl"
              style={{ color: "var(--fg-primary)" }}
            >
              DSA Pattern Sheet (16 Problems)
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--fg-secondary)" }}>
              Practice step-by-step reasoning with TraceWise AI tutoring or inspect synchronized visualizers, flowcharts, and sandboxed Code Lab tests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-data">
            <span
              className="rounded-lg border px-3 py-1.5 font-semibold"
              style={{
                backgroundColor: "var(--bg-panel)",
                borderColor: "var(--border-subtle)",
                color: "var(--fg-primary)",
              }}
            >
              Completed: {solvedIds.length} / {DSA_PROBLEM_CATALOG.length}
            </span>
            <span
              className="rounded-lg border px-3 py-1.5 font-semibold"
              style={{
                backgroundColor: "var(--bg-panel)",
                borderColor: "var(--border-subtle)",
                color: "var(--fg-primary)",
              }}
            >
              Starred: {starredIds.length}
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--fg-muted)" }}
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search DSA problems"
                placeholder="Search by problem name, pattern, or concept..."
                className="w-full rounded-xl border py-2 pl-9 pr-3 text-sm"
                style={{
                  backgroundColor: "var(--bg-panel)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--fg-primary)",
                }}
              />
            </div>

            <div className="inline-flex rounded-xl border p-0.5" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-well)" }}>
              {(["All", "Easy", "Medium"] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff)}
                  className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: selectedDifficulty === diff ? "var(--bg-panel)" : "transparent",
                    color: selectedDifficulty === diff ? "var(--fg-primary)" : "var(--fg-secondary)",
                  }}
                >
                  {diff}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyStarred((s) => !s)}
              aria-pressed={onlyStarred}
              className="btn-secondary inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={
                onlyStarred
                  ? {
                      backgroundColor: "var(--accent-amber-soft)",
                      borderColor: "var(--accent-amber)",
                      color: "var(--accent-amber)",
                    }
                  : undefined
              }
            >
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revision Starred</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPattern("All")}
              className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: selectedPattern === "All" ? "var(--accent-primary)" : "var(--bg-panel)",
                borderColor: selectedPattern === "All" ? "var(--accent-primary)" : "var(--border-subtle)",
                color: selectedPattern === "All" ? "var(--accent-primary-fg)" : "var(--fg-secondary)",
              }}
            >
              All Patterns ({DSA_PROBLEM_CATALOG.length})
            </button>
            {DSA_PATTERN_LIST.map((pattern) => {
              const active = selectedPattern === pattern;
              return (
                <button
                  key={pattern}
                  type="button"
                  onClick={() => setSelectedPattern(pattern)}
                  className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: active ? "var(--accent-primary)" : "var(--bg-panel)",
                    borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                    color: active ? "var(--accent-primary-fg)" : "var(--fg-secondary)",
                  }}
                >
                  {pattern}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Responsive Problem Rows */}
        <div className="surface-panel mt-6 overflow-hidden rounded">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm" style={{ color: "var(--fg-secondary)" }}>
              No problems match the current filter. Reset filters above to view all 16 DSA exercises.
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {filtered.map((problem) => {
                const isStarred = starredIds.includes(problem.id);
                const isSolved = solvedIds.includes(problem.id);

                return (
                  <div
                    key={problem.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-6"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold font-mono-data" style={{ color: "var(--fg-muted)" }}>
                          #{String(problem.order).padStart(2, "0")}
                        </span>
                        <h2 className="text-base font-semibold" style={{ color: "var(--fg-primary)" }}>
                          <Link href={`/visualizer?problem=${problem.id}`} className="hover:underline">
                            {problem.title}
                          </Link>
                        </h2>
                        {isSolved && (
                          <span
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold"
                            style={{
                              backgroundColor: "var(--accent-primary-soft)",
                              color: "var(--accent-primary)",
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>Completed</span>
                          </span>
                        )}
                      </div>

                      <p className="text-sm leading-relaxed" style={{ color: "var(--fg-secondary)" }}>
                        {problem.summary}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        <span
                          className="rounded-md px-2 py-0.5 font-medium"
                          style={{
                            backgroundColor: "var(--bg-well)",
                            color: "var(--fg-primary)",
                          }}
                        >
                          {problem.pattern}
                        </span>
                        <span
                          className="rounded-md px-2 py-0.5 font-semibold"
                          style={{
                            backgroundColor:
                              problem.difficulty === "Easy"
                                ? "var(--accent-primary-soft)"
                                : "var(--accent-amber-soft)",
                            color:
                              problem.difficulty === "Easy"
                                ? "var(--accent-primary)"
                                : "var(--accent-amber)",
                          }}
                        >
                          {problem.difficulty}
                        </span>
                        <span className="font-mono-data" style={{ color: "var(--fg-secondary)" }}>
                          {problem.timeComplexity} · {problem.spaceComplexity}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStar(problem.id)}
                        aria-label={isStarred ? `Remove star from ${problem.title}` : `Star ${problem.title} for revision`}
                        aria-pressed={isStarred}
                        className="btn-secondary inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2.5"
                        style={
                          isStarred
                            ? {
                                backgroundColor: "var(--accent-amber-soft)",
                                borderColor: "var(--accent-amber)",
                                color: "var(--accent-amber)",
                              }
                            : undefined
                        }
                      >
                        <Star className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <Link
                        href={`/visualizer?problem=${problem.id}`}
                        className="btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Visualize</span>
                      </Link>

                      <Link
                        href={`/practice?problem=${problem.id}`}
                        className="btn-primary inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Practice AI</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
