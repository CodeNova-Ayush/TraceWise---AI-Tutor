"use client";

import { Gauge, Layers, Split } from "lucide-react";
import { getComplexityProfile } from "@/lib/dsa/complexity-profiles";
import type { DsaProblemSpec } from "@/lib/dsa/problems.public";

export function VisualizationCardsDeck({ problem }: { problem: DsaProblemSpec }) {
  const profile = getComplexityProfile(problem);
  const speedupPct = Math.max(
    12,
    Math.min(
      98,
      Math.round(
        ((profile.naiveSampleOps - profile.optimalSampleOps) / profile.naiveSampleOps) * 100,
      ),
    ),
  );

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {/* Card 1: State / Search Space Progression */}
      <article className="surface-panel min-w-0 rounded p-4">
        <div
          className="flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase"
          style={{ color: "var(--accent-primary)" }}
        >
          <Split className="h-3.5 w-3.5" aria-hidden="true" />
          <span>EXECUTION DYNAMICS</span>
        </div>
        <h3 className="mt-1 text-sm font-bold" style={{ color: "var(--fg-primary)" }}>
          {profile.progressionTitle}
        </h3>
        <div className="mt-3 space-y-2 font-mono-data text-xs">
          {profile.progressionSteps.map((pct, i) => (
            <div key={i} className="space-y-1">
              <div className="flex justify-between" style={{ color: "var(--fg-secondary)" }}>
                <span>
                  {profile.progressionLabelPrefix} {i + 1}
                </span>
                <span>
                  {pct}
                  {profile.progressionUnit}
                </span>
              </div>
              <div
                className="h-2 w-full rounded-sm border"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-well)" }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: "var(--accent-primary)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </article>

      {/* Card 2: Exact Brute-Force vs Optimal Gain */}
      <article className="surface-panel min-w-0 rounded p-4">
        <div
          className="flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase"
          style={{ color: "var(--accent-primary)" }}
        >
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          <span>EFFICIENCY DELTA</span>
        </div>
        <h3 className="mt-1 text-sm font-bold" style={{ color: "var(--fg-primary)" }}>
          Optimal vs Brute-Force Work
        </h3>
        <div className="mt-3 space-y-2.5 font-mono-data text-xs">
          <div>
            <div className="flex justify-between gap-2" style={{ color: "var(--fg-secondary)" }}>
              <span className="truncate">{profile.naiveLabel}</span>
              <span className="shrink-0">{profile.naiveSampleOps} ops</span>
            </div>
            <div
              className="mt-1 h-3 w-full rounded-sm"
              style={{ backgroundColor: "var(--fg-muted)", opacity: 0.45 }}
            />
          </div>
          <div>
            <div className="flex justify-between gap-2" style={{ color: "var(--accent-primary)" }}>
              <span className="truncate">
                {problem.pattern} ({problem.timeComplexity})
              </span>
              <span className="shrink-0">{profile.optimalSampleOps} ops</span>
            </div>
            <div
              className="mt-1 h-3 rounded-sm"
              style={{
                width: `${Math.max(8, 100 - speedupPct)}%`,
                backgroundColor: "var(--accent-primary)",
              }}
            />
          </div>
          <p className="pt-1 font-sans text-xs" style={{ color: "var(--fg-secondary)" }}>
            Eliminates <strong style={{ color: "var(--fg-primary)" }}>~{speedupPct}%</strong> redundant work on this problem&apos;s sample input.
          </p>
        </div>
      </article>

      {/* Card 3: Core Invariant & Setup */}
      <article className="surface-panel min-w-0 rounded p-4">
        <div
          className="flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase"
          style={{ color: "var(--accent-primary)" }}
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>CORE INVARIANT</span>
        </div>
        <h3 className="mt-1 text-sm font-bold" style={{ color: "var(--fg-primary)" }}>
          {problem.pattern} Strategy
        </h3>
        <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--fg-secondary)" }}>
          {problem.intuitionConcept}
        </p>
        <div
          className="mt-3 space-y-1 border-t pt-2 font-mono-data text-[11px]"
          style={{ borderColor: "var(--border-subtle)", color: "var(--fg-primary)" }}
        >
          <div>Target: {problem.targetDisplay}</div>
          <div>
            Bounds: {problem.timeComplexity} · {problem.spaceComplexity}
          </div>
        </div>
      </article>
    </div>
  );
}
