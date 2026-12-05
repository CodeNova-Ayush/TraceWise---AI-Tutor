"use client";

import { useState } from "react";
import { Activity, Cpu } from "lucide-react";
import {
  getComplexityProfile,
  type SpaceTierId,
  type TimeCurveId,
} from "@/lib/dsa/complexity-profiles";
import type { DsaProblemSpec } from "@/lib/dsa/problems.public";

const CURVE_DEFS: Array<{
  id: TimeCurveId;
  label: string;
  evalNorm: (t: number) => number;
}> = [
  { id: "O(1)", label: "O(1)", evalNorm: () => 0.06 },
  { id: "O(log n)", label: "O(log n)", evalNorm: (t) => 0.08 + (0.16 * Math.log2(1 + t * 15)) / 4 },
  { id: "O(n)", label: "O(n)", evalNorm: (t) => 0.08 + 0.44 * t },
  { id: "O(n log M/k)", label: "O(n log M/k)", evalNorm: (t) => 0.08 + 0.66 * Math.pow(t, 1.12) },
  { id: "O(n^2)", label: "O(n²)", evalNorm: (t) => 0.08 + 0.86 * (t * t) },
];

const SPACE_TIERS: Array<{ id: SpaceTierId; label: string; height: number }> = [
  { id: "O(1)", label: "O(1)", height: 18 },
  { id: "O(log n / h)", label: "O(log n / h)", height: 42 },
  { id: "O(k / Σ)", label: "O(k / Σ)", height: 64 },
  { id: "O(n)", label: "O(N)", height: 96 },
];

function buildPolyline(evalNorm: (t: number) => number): string {
  const pts: string[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = 32 + t * 248;
    const y = 136 - evalNorm(t) * 116;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function ComplexityGraphsCard({ problem }: { problem: DsaProblemSpec }) {
  const [scaleN, setScaleN] = useState<number>(1024);
  const profile = getComplexityProfile(problem);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Card 1: Time Complexity Growth Curve */}
      <section aria-labelledby="time-complexity-graph" className="surface-panel min-w-0 rounded p-4 sm:p-5">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span
              className="inline-flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase"
              style={{ color: "var(--accent-primary)" }}
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>TIME COMPLEXITY GRAPH</span>
            </span>
            <h3 id="time-complexity-graph" className="mt-0.5 text-base font-bold" style={{ color: "var(--fg-primary)" }}>
              {problem.timeComplexity} · Exact Input Scaling
            </h3>
          </div>

          <div
            className="inline-flex rounded border p-0.5 font-mono-data text-xs"
            style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-well)" }}
          >
            {[16, 256, 1024, 65536].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setScaleN(n)}
                className="cursor-pointer rounded px-2 py-0.5 font-semibold transition-colors"
                style={{
                  backgroundColor: scaleN === n ? "var(--accent-primary)" : "transparent",
                  color: scaleN === n ? "var(--accent-primary-fg)" : "var(--fg-secondary)",
                }}
              >
                n={n >= 1024 ? `${n / 1024}K` : n}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 rounded border p-3" style={{ borderColor: "var(--border-subtle)", backgroundColor: "#111419" }}>
          <svg
            viewBox="0 0 300 155"
            className="w-full"
            role="img"
            aria-label={`Time complexity comparison highlighting ${problem.timeComplexity} curve`}
          >
            <line x1="32" y1="14" x2="32" y2="136" stroke="#475060" strokeWidth="1" />
            <line x1="32" y1="136" x2="285" y2="136" stroke="#475060" strokeWidth="1" />
            <text x="12" y="22" fill="#9ca3af" fontSize="8" fontFamily="monospace">
              OPS
            </text>
            <text x="262" y="148" fill="#9ca3af" fontSize="8" fontFamily="monospace">
              N →
            </text>

            {CURVE_DEFS.map((curve) => {
              const isActive = curve.id === profile.timeCurve;
              const pts = buildPolyline(curve.evalNorm);
              const endY = 136 - curve.evalNorm(1) * 116;
              return (
                <g key={curve.id}>
                  <polyline
                    fill="none"
                    points={pts}
                    stroke={isActive ? "#ff7a45" : "#4b5563"}
                    strokeWidth={isActive ? "3" : "1.2"}
                    strokeDasharray={isActive ? undefined : "3 3"}
                  />
                  {isActive && <circle cx="280" cy={endY} r="4" fill="#ff7a45" stroke="#f5eed8" strokeWidth="1.2" />}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-data text-xs">
          <span style={{ color: "var(--fg-secondary)" }}>Estimated ops at N={scaleN.toLocaleString()}:</span>
          <strong style={{ color: "var(--accent-primary)" }}>
            ~{profile.timeOpsAt(scaleN)} ({problem.timeComplexity})
          </strong>
        </div>

        <div className="mt-2 flex flex-wrap gap-2 font-mono-data text-[11px]" style={{ color: "var(--fg-secondary)" }}>
          {CURVE_DEFS.map((c) => {
            const active = c.id === profile.timeCurve;
            return (
              <span
                key={c.id}
                className="rounded border px-1.5 py-0.5"
                style={{
                  borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                  color: active ? "var(--accent-primary)" : "var(--fg-secondary)",
                  fontWeight: active ? 700 : 400,
                }}
              >
                {c.label}
              </span>
            );
          })}
        </div>
      </section>

      {/* Card 2: Space Complexity & Memory Profile */}
      <section aria-labelledby="space-complexity-graph" className="surface-panel min-w-0 rounded p-4 sm:p-5">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span
              className="inline-flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase"
              style={{ color: "var(--accent-primary)" }}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              <span>SPACE COMPLEXITY PROFILE</span>
            </span>
            <h3 id="space-complexity-graph" className="mt-0.5 text-base font-bold" style={{ color: "var(--fg-primary)" }}>
              {problem.spaceComplexity} · Auxiliary Memory
            </h3>
          </div>
          <span
            className="rounded border px-2 py-0.5 font-mono-data text-xs font-bold"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-well)",
              color: "var(--fg-primary)",
            }}
          >
            {profile.spaceCategoryLabel}
          </span>
        </div>

        <div className="mt-3 rounded border p-3" style={{ borderColor: "var(--border-subtle)", backgroundColor: "#111419" }}>
          <svg
            viewBox="0 0 300 155"
            className="w-full"
            role="img"
            aria-label={`Space complexity graph highlighting ${problem.spaceComplexity} auxiliary memory`}
          >
            <line x1="32" y1="14" x2="32" y2="136" stroke="#475060" strokeWidth="1" />
            <line x1="32" y1="136" x2="285" y2="136" stroke="#475060" strokeWidth="1" />
            <text x="10" y="22" fill="#9ca3af" fontSize="8" fontFamily="monospace">
              MEM
            </text>
            <text x="262" y="148" fill="#9ca3af" fontSize="8" fontFamily="monospace">
              N →
            </text>

            {SPACE_TIERS.map((bar, idx) => {
              const x = 44 + idx * 60;
              const y = 136 - bar.height;
              const active = bar.id === profile.spaceTier;
              return (
                <g key={bar.id}>
                  <rect
                    x={x}
                    y={y}
                    width="34"
                    height={bar.height}
                    rx="2"
                    fill={active ? "#ff7a45" : "#252d3a"}
                    stroke={active ? "#f5eed8" : "#4b5563"}
                    strokeWidth="1"
                  />
                  <text
                    x={x + 17}
                    y="149"
                    textAnchor="middle"
                    fill={active ? "#ff7a45" : "#9ca3af"}
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {bar.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-data text-xs">
          <span style={{ color: "var(--fg-secondary)" }}>Auxiliary units at N={scaleN.toLocaleString()}:</span>
          <strong style={{ color: "var(--accent-primary)" }}>
            {profile.spaceUnitsAt(scaleN)} ({problem.spaceComplexity})
          </strong>
        </div>
        <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--fg-secondary)" }}>
          {profile.spaceExplanation}
        </p>
      </section>
    </div>
  );
}
