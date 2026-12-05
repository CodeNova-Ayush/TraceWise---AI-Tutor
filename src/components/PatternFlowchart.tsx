"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Play, RotateCcw } from "lucide-react";
import {
  DSA_PROBLEM_CATALOG,
  PATTERN_FLOWCHART_NODES,
} from "@/lib/dsa/problems.public";

export function PatternFlowchart() {
  const [pathIds, setPathIds] = useState<string[]>(["start"]);
  const currentId = pathIds[pathIds.length - 1];
  const currentNode = PATTERN_FLOWCHART_NODES[currentId] ?? PATTERN_FLOWCHART_NODES.start;

  const matchingProblems = currentNode.pattern
    ? DSA_PROBLEM_CATALOG.filter((p) => p.pattern === currentNode.pattern)
    : [];

  const selectNext = (targetId: string) => {
    setPathIds((prev) => [...prev, targetId]);
  };

  const jumpToPathIndex = (idx: number) => {
    setPathIds((prev) => prev.slice(0, idx + 1));
  };

  const resetTree = () => {
    setPathIds(["start"]);
  };

  const patternLeaves = Object.values(PATTERN_FLOWCHART_NODES).filter(
    (n) => n.category === "pattern",
  );

  return (
    <section aria-labelledby="flowchart-heading" className="surface-panel rounded p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            <span>Interactive Pattern Decision Flowchart</span>
          </div>
          <h2 id="flowchart-heading" className="mt-1 font-display text-2xl font-semibold" style={{ color: "var(--fg-primary)" }}>
            Find the Right Algorithm Pattern From Constraints
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--fg-secondary)" }}>
            Step through input shape and objective below to route directly to the highest-ROI pattern, code template, and live problems.
          </p>
        </div>

        <button
          type="button"
          onClick={resetTree}
          className="btn-secondary inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Path</span>
        </button>
      </div>

      {/* Decision Breadcrumb Trail */}
      <nav aria-label="Decision path" className="mt-4 flex flex-wrap items-center gap-2 text-xs font-mono-data">
        {pathIds.map((nodeId, idx) => {
          const node = PATTERN_FLOWCHART_NODES[nodeId];
          if (!node) return null;
          const isCurrent = idx === pathIds.length - 1;
          return (
            <div key={nodeId} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => jumpToPathIndex(idx)}
                className="cursor-pointer rounded-md border px-2.5 py-1 font-semibold transition-colors"
                style={{
                  backgroundColor: isCurrent ? "var(--accent-primary)" : "var(--bg-well)",
                  borderColor: isCurrent ? "var(--accent-primary)" : "var(--border-subtle)",
                  color: isCurrent ? "var(--accent-primary-fg)" : "var(--fg-primary)",
                }}
              >
                {node.pattern || (idx === 0 ? "1. Input" : "2. Condition")}
              </button>
              {idx < pathIds.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5" style={{ color: "var(--fg-muted)" }} aria-hidden="true" />
              )}
            </div>
          );
        })}
      </nav>

      {/* Active Node Decision Section */}
      <div
        className="mt-5 border-t pt-5"
        style={{
          borderColor: currentNode.category === "pattern" ? "var(--accent-primary)" : "var(--border-subtle)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold" style={{ color: "var(--fg-primary)" }}>
            {currentNode.question}
          </h3>
          {currentNode.complexity && (
            <span
              className="rounded-md border px-2.5 py-0.5 text-xs font-semibold font-mono-data"
              style={{
                backgroundColor: "var(--bg-panel)",
                borderColor: "var(--border-subtle)",
                color: "var(--accent-primary)",
              }}
            >
              {currentNode.complexity}
            </span>
          )}
        </div>

        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: "var(--fg-secondary)" }}>
          {currentNode.detail}
        </p>

        {currentNode.nextIds.length > 0 && (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {currentNode.nextIds.map((branch) => (
              <button
                key={branch.targetId}
                type="button"
                onClick={() => selectNext(branch.targetId)}
                className="btn-secondary flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-semibold"
              >
                <span>{branch.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}

        {currentNode.templateSnippet && (
          <div className="mt-4 space-y-3">
            <pre
              className="overflow-x-auto rounded-lg border p-3.5 text-xs font-mono-data"
              style={{
                backgroundColor: "var(--bg-panel)",
                borderColor: "var(--border-subtle)",
                color: "var(--fg-primary)",
              }}
            >
              <code>{currentNode.templateSnippet}</code>
            </pre>

            {matchingProblems.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider font-mono-data" style={{ color: "var(--fg-secondary)" }}>
                  Matching Problems In Catalog ({matchingProblems.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {matchingProblems.map((p) => (
                    <Link
                      key={p.id}
                      href={`/practice?problem=${p.id}`}
                      className="btn-primary inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        #{p.order} {p.title}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick Jump Across All 9 Core Patterns */}
      <div className="mt-6 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider font-mono-data" style={{ color: "var(--fg-secondary)" }}>
          Quick Jump to Any Pattern Leaf
        </p>
        <div className="flex flex-wrap gap-1.5">
          {patternLeaves.map((leaf) => {
            const active = leaf.id === currentNode.id;
            return (
              <button
                key={leaf.id}
                type="button"
                onClick={() => setPathIds(["start", leaf.id])}
                className="cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--accent-primary-soft)" : "var(--bg-panel)",
                  borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                  color: active ? "var(--accent-primary)" : "var(--fg-secondary)",
                }}
              >
                {leaf.pattern}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
