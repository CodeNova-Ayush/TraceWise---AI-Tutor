"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Code2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Target,
} from "lucide-react";
import type { DsaProblemSpec } from "@/lib/dsa/problems.public";
import type {
  AlgorithmVisualStep,
  CanonicalSolutionPayload,
  LearnerClaimedTrace,
  RunStatus,
} from "@/types/tutoring";

interface AlgorithmVisualizerProps {
  problem: DsaProblemSpec;
  status: RunStatus;
  workedSolution: CanonicalSolutionPayload | null;
  learnerClaimedTrace?: LearnerClaimedTrace;
  showCodeTabs?: boolean;
  activeStepIndex?: number;
  onStepIndexChange?: (idx: number) => void;
}

export function AlgorithmVisualizer({
  problem,
  status,
  workedSolution,
  learnerClaimedTrace,
  showCodeTabs = true,
  activeStepIndex,
  onStepIndexChange,
}: AlgorithmVisualizerProps) {
  const [internalStepIndex, setInternalStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<number>(1400);
  const [codeLang, setCodeLang] = useState<"typescript" | "python" | "cpp">("typescript");

  const visualSteps: AlgorithmVisualStep[] = workedSolution?.visualSteps ?? [];
  const hasWalkthrough = visualSteps.length > 0;
  const stepIndex = Math.min(
    activeStepIndex ?? internalStepIndex,
    Math.max(0, visualSteps.length - 1),
  );
  const setStepIndex = (next: number | ((prev: number) => number)) => {
    const resolved = typeof next === "function" ? next(stepIndex) : next;
    const clamped = Math.max(0, Math.min(resolved, Math.max(0, visualSteps.length - 1)));
    setInternalStepIndex(clamped);
    onStepIndexChange?.(clamped);
  };

  const activeStep = hasWalkthrough
    ? visualSteps[stepIndex]
    : null;

  useEffect(() => {
    setInternalStepIndex(0);
    onStepIndexChange?.(0);
    setIsPlaying(false);
  }, [workedSolution, problem.id, onStepIndexChange]);

  useEffect(() => {
    if (!isPlaying || !hasWalkthrough) return;
    const timer = window.setInterval(() => {
      const next = stepIndex + 1;
      if (next >= visualSteps.length) {
        setIsPlaying(false);
        return;
      }
      setInternalStepIndex(next);
      onStepIndexChange?.(next);
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, hasWalkthrough, visualSteps.length, speedMs, stepIndex, onStepIndexChange]);

  const elements = problem.initialElements;
  const isGridMode = problem.id === "gr-num-islands";
  const isCanonicalBs = problem.id === "bs-canonical";
  const hasLearnerMarks =
    isCanonicalBs &&
    status === "ACTIVE" &&
    learnerClaimedTrace &&
    (learnerClaimedTrace.claimedMids.length > 0 ||
      learnerClaimedTrace.initialLow !== undefined ||
      learnerClaimedTrace.initialHigh !== undefined);

  return (
    <section aria-labelledby="visualizer-heading" className="surface-panel rounded p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="visualizer-heading" className="text-base font-semibold" style={{ color: "var(--fg-primary)" }}>
            {hasWalkthrough ? "Interactive Algorithm Visualizer" : "Practice Problem Visualizer"}
          </h2>
          <p className="text-xs" style={{ color: "var(--fg-secondary)" }}>
            {problem.pattern} · {problem.timeComplexity} / {problem.spaceComplexity}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold font-mono-data"
          style={{
            backgroundColor: "var(--accent-primary-soft)",
            borderColor: "var(--border-subtle)",
            color: "var(--accent-primary)",
          }}
        >
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{problem.targetDisplay}</span>
        </div>
      </div>

      {/* Main Data Structure Render */}
      {isGridMode ? (
        <div
          className="mx-auto grid max-w-xs grid-cols-4 gap-1.5"
          role="group"
          aria-label="4 by 4 land and water grid"
        >
          {elements.map((val, idx) => {
            const isFound = activeStep?.foundIndices.includes(idx);
            const isActive = activeStep?.activeIndices.includes(idx);
            return (
              <div
                key={idx}
                className="flex h-11 items-center justify-center rounded-lg border text-sm font-semibold font-mono-data transition-all duration-200"
                style={{
                  backgroundColor: isFound
                    ? "var(--accent-primary)"
                    : isActive
                      ? "var(--accent-amber-soft)"
                      : val === 1
                        ? "var(--bg-well)"
                        : "var(--bg-canvas)",
                  borderColor: isFound || isActive ? "var(--accent-primary)" : "var(--border-subtle)",
                  color: isFound ? "var(--accent-primary-fg)" : "var(--fg-primary)",
                }}
              >
                {val}
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="flex flex-wrap items-center justify-center gap-1.5"
          role="group"
          aria-label={`${problem.title} indexed elements`}
        >
          {elements.map((val, idx) => {
            let cellBg = "var(--bg-well)";
            let cellBorder = "var(--border-subtle)";
            let cellFg = "var(--fg-primary)";
            let cellOpacity = 1;
            let badge: string | null = null;
            let badgeColor = "var(--fg-secondary)";

            if (activeStep) {
              const isEliminated = activeStep.eliminatedIndices.includes(idx);
              const isFound = activeStep.foundIndices.includes(idx);
              const isActive = activeStep.activeIndices.includes(idx);
              const ptr = activeStep.pointerLabels?.[idx];

              if (isEliminated && !isFound) cellOpacity = 0.35;
              if (isFound) {
                cellBg = "var(--accent-primary)";
                cellBorder = "var(--accent-primary)";
                cellFg = "var(--accent-primary-fg)";
                badge = ptr || "FOUND";
                badgeColor = "var(--accent-primary)";
              } else if (ptr && (ptr.includes("mid") || ptr.includes("curr") || ptr.includes("L") || ptr.includes("R"))) {
                cellBg = "var(--accent-amber-soft)";
                cellBorder = "var(--accent-amber)";
                badge = ptr;
                badgeColor = "var(--accent-amber)";
              } else if (isActive) {
                cellBorder = "var(--border-strong)";
                if (ptr) {
                  badge = ptr;
                  badgeColor = "var(--accent-teal)";
                }
              } else if (ptr) {
                badge = ptr;
                badgeColor = "var(--accent-teal)";
              }
            } else if (hasLearnerMarks && learnerClaimedTrace) {
              const claimedMid = learnerClaimedTrace.claimedMids.includes(idx);
              const claimedLow = learnerClaimedTrace.initialLow === idx;
              const claimedHigh = learnerClaimedTrace.initialHigh === idx;
              if (claimedMid) {
                cellBorder = "var(--border-strong)";
                badge = "claimed";
              } else if (claimedLow) {
                badge = "L?";
              } else if (claimedHigh) {
                badge = "H?";
              }
            }

            return (
              <div key={idx} className="flex items-center gap-1.5">
                <div
                  className="flex min-w-[2.15rem] flex-col items-center gap-1 transition-opacity duration-200"
                  style={{ opacity: cellOpacity }}
                >
                  <span className="text-xs font-mono-data" style={{ color: "var(--fg-secondary)" }}>
                    {idx}
                  </span>
                  <div
                    className="flex h-11 min-w-[2.15rem] items-center justify-center rounded-lg border px-1.5 text-sm font-semibold font-mono-data transition-colors duration-200"
                    style={{
                      backgroundColor: cellBg,
                      borderColor: cellBorder,
                      color: cellFg,
                    }}
                  >
                    {val}
                  </div>
                  <span
                    className="min-h-4 text-xs font-semibold uppercase tracking-wide font-mono-data"
                    style={{ color: badgeColor }}
                  >
                    {badge ?? ""}
                  </span>
                </div>
                {problem.visualizerMode === "linked_list" && idx < elements.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--fg-muted)" }} aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Auxiliary Structure State (Stack / Queue / Heap / DP Array) */}
      {activeStep?.auxiliaryStructure && (
        <div
          className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: "var(--bg-well)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <span className="font-semibold font-mono-data" style={{ color: "var(--accent-primary)" }}>
            {activeStep.auxiliaryStructure.label}:
          </span>
          {activeStep.auxiliaryStructure.items.length === 0 ? (
            <span className="font-mono-data" style={{ color: "var(--fg-secondary)" }}>
              [ empty ]
            </span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {activeStep.auxiliaryStructure.items.map((item, i) => (
                <span
                  key={i}
                  className="rounded border px-2 py-0.5 font-mono-data font-semibold"
                  style={{
                    backgroundColor: "var(--bg-panel)",
                    borderColor: "var(--border-strong)",
                    color: "var(--fg-primary)",
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Neutral Pre-Reveal Caption OR Full Synchronized VisuAlgo Playback */}
      {!hasWalkthrough ? (
        <p
          className="mt-3 border-t pt-3 text-sm leading-relaxed text-pretty"
          style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
        >
          {status === "COMPLETED"
            ? "Completed via your own demonstrated reasoning without requiring the worked solution."
            : hasLearnerMarks
              ? "Active run: showing only positions you have mentioned. No hints are revealed visually."
              : `Active run: neutral 0-based array (indices 0–${Math.max(0, elements.length - 1)}). Visual pointers remain neutral until\u00A0authorized.`}
        </p>
      ) : (
        <div className="mt-4 space-y-4 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
          {/* Playback Controls + Speed Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold font-mono-data" style={{ color: "var(--accent-primary)" }}>
              {isCanonicalBs && workedSolution?.steps[stepIndex]
                ? `Iteration ${workedSolution.steps[stepIndex].iteration} of ${workedSolution.steps.length} · low=${workedSolution.steps[stepIndex].low}, high=${workedSolution.steps[stepIndex].high}, mid=${workedSolution.steps[stepIndex].mid} (val=${workedSolution.steps[stepIndex].value})`
                : `Step ${activeStep?.iteration} of ${visualSteps.length} · ${activeStep?.title}`}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((i) => Math.max(0, i - 1));
                  }}
                  disabled={stepIndex === 0}
                  className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg disabled:opacity-40"
                  aria-label="Previous step"
                >
                  <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="btn-primary inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
                  aria-label={isPlaying ? "Pause visualization" : "Play visualization"}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((i) => Math.min(visualSteps.length - 1, i + 1));
                  }}
                  disabled={stepIndex >= visualSteps.length - 1}
                  className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg disabled:opacity-40"
                  aria-label="Next step"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex(0);
                  }}
                  className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg"
                  aria-label="Restart visualization"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <select
                aria-label="Playback speed"
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="rounded-lg border px-2 py-1 text-xs font-mono-data"
                style={{
                  backgroundColor: "var(--bg-well)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--fg-primary)",
                }}
              >
                <option value={2200}>0.5x</option>
                <option value={1400}>1x</option>
                <option value={750}>2x</option>
              </select>
            </div>
          </div>

          {/* Interactive Timeline Scrubber */}
          <input
            type="range"
            aria-label="Walkthrough step scrubber"
            min={0}
            max={Math.max(0, visualSteps.length - 1)}
            value={stepIndex}
            onChange={(e) => {
              setIsPlaying(false);
              setStepIndex(Number(e.target.value));
            }}
            className="w-full accent-[var(--accent-primary)]"
          />

          {/* Live Variable Watch & Narrative */}
          {activeStep && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-xs font-mono-data">
                {Object.entries(activeStep.variables).map(([k, v]) => (
                  <span
                    key={k}
                    className="rounded border px-2 py-0.5"
                    style={{
                      backgroundColor: "var(--bg-well)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--fg-primary)",
                    }}
                  >
                    {k} = <strong style={{ color: "var(--accent-primary)" }}>{v}</strong>
                  </span>
                ))}
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--fg-primary)" }}>
                {activeStep.decision}
              </p>
            </div>
          )}

          {/* Synchronized VisuAlgo-Style Pseudocode Trace */}
          <div className="border-t pt-3.5" style={{ borderColor: "var(--border-subtle)" }}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider font-mono-data" style={{ color: "var(--fg-secondary)" }}>
              Synchronized Execution Trace
            </p>
            <div className="space-y-0.5 text-xs font-mono-data">
              {problem.pseudocodeLines.map((line, i) => {
                const lineNum = i + 1;
                const active = activeStep?.pseudocodeLine === lineNum;
                return (
                  <div
                    key={lineNum}
                    className="rounded px-2.5 py-1"
                    style={{
                      backgroundColor: active ? "var(--accent-primary)" : "transparent",
                      color: active ? "var(--accent-primary-fg)" : "var(--fg-primary)",
                      fontWeight: active ? 700 : 400,
                    }}
                  >
                    {line}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Multi-Language Solution Reference (Strictly rendered ONLY when workedSolution is unlocked) */}
          {showCodeTabs && workedSolution?.codeSolutions && (
            <div className="space-y-2 border-t pt-3.5" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--fg-primary)" }}>
                  <Code2 className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
                  <span>Reference Implementation</span>
                </span>
                <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-well)" }}>
                  {(["typescript", "python", "cpp"] as const).map((langKey) => (
                    <button
                      key={langKey}
                      type="button"
                      onClick={() => setCodeLang(langKey)}
                      className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold uppercase font-mono-data"
                      style={{
                        backgroundColor: codeLang === langKey ? "var(--bg-panel)" : "transparent",
                        color: codeLang === langKey ? "var(--fg-primary)" : "var(--fg-secondary)",
                      }}
                    >
                      {langKey === "cpp" ? "C++" : langKey === "typescript" ? "TS" : "Python"}
                    </button>
                  ))}
                </div>
              </div>
              <pre
                className="overflow-x-auto rounded-xl p-3.5 text-xs leading-relaxed font-mono-data"
                style={{
                  backgroundColor: "var(--bg-well)",
                  color: "var(--fg-primary)",
                }}
              >
                <code>{workedSolution.codeSolutions[codeLang]}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
