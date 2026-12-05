"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Play, Sliders, Sparkles } from "lucide-react";
import { AlgorithmVisualizer } from "@/components/AlgorithmVisualizer";
import { AnimatedConceptReel } from "@/components/AnimatedConceptReel";
import { ComplexityGraphsCard } from "@/components/ComplexityGraphsCard";
import { PatternFlowchart } from "@/components/PatternFlowchart";
import { QuestionExplainerBot } from "@/components/QuestionExplainerBot";
import { SiteHeader } from "@/components/SiteHeader";
import { VisualizationCardsDeck } from "@/components/VisualizationCardsDeck";
import {
  DSA_PROBLEM_CATALOG,
  getDsaProblemById,
} from "@/lib/dsa/problems.public";
import type { AlgorithmVisualStep, CanonicalSolutionPayload } from "@/types/tutoring";

interface VisualizerLabViewProps {
  initialProblemId?: string;
  solutionsById: Record<string, CanonicalSolutionPayload>;
}

function buildCustomBinarySearchSolution(
  arr: number[],
  target: number,
): CanonicalSolutionPayload {
  let low = 0;
  let high = arr.length - 1;
  let iter = 1;
  const visualSteps: AlgorithmVisualStep[] = [];
  const midSequence: number[] = [];

  while (low <= high && iter <= 12) {
    const mid = Math.floor((low + high) / 2);
    midSequence.push(mid);
    const val = arr[mid];
    const eliminated: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (i < low || i > high) eliminated.push(i);
    }

    if (val === target) {
      visualSteps.push({
        iteration: iter,
        pseudocodeLine: 4,
        title: `Iteration ${iter} · Match Found`,
        decision: `low=${low}, high=${high}, mid=${mid}. array[${mid}] = ${val} equals target ${target}! Found at index ${mid}.`,
        variables: { low, high, mid, val, target },
        activeIndices: [mid],
        eliminatedIndices: eliminated,
        foundIndices: [mid],
        pointerLabels: { [mid]: "FOUND" },
      });
      return {
        steps: [],
        visualSteps,
        finalIndex: mid,
        inspections: iter,
        midSequence,
        explanation: `Found target ${target} at index ${mid} in ${iter} checks.`,
      };
    }

    const activeIndices: number[] = [];
    for (let i = low; i <= high; i++) activeIndices.push(i);

    if (val < target) {
      visualSteps.push({
        iteration: iter,
        pseudocodeLine: 5,
        title: `Iteration ${iter} · Shift Right`,
        decision: `array[${mid}] = ${val} < ${target}, discard left half and update low = ${mid + 1}.`,
        variables: { low, high, mid, val, target },
        activeIndices,
        eliminatedIndices: eliminated,
        foundIndices: [],
        pointerLabels: { [low]: "low", [mid]: "mid", [high]: "high" },
      });
      low = mid + 1;
    } else {
      visualSteps.push({
        iteration: iter,
        pseudocodeLine: 6,
        title: `Iteration ${iter} · Shift Left`,
        decision: `array[${mid}] = ${val} > ${target}, discard right half and update high = ${mid - 1}.`,
        variables: { low, high, mid, val, target },
        activeIndices,
        eliminatedIndices: eliminated,
        foundIndices: [],
        pointerLabels: { [low]: "low", [mid]: "mid", [high]: "high" },
      });
      high = mid - 1;
    }
    iter++;
  }

  visualSteps.push({
    iteration: iter,
    pseudocodeLine: 7,
    title: "Target Absent (low > high)",
    decision: `low (${low}) crossed high (${high}), proving ${target} is absent.`,
    variables: { low, high, target, result: -1 },
    activeIndices: [],
    eliminatedIndices: arr.map((_, i) => i),
    foundIndices: [],
  });

  return {
    steps: [],
    visualSteps,
    finalIndex: -1,
    inspections: midSequence.length,
    midSequence,
    explanation: `Target ${target} is absent from the custom sorted array.`,
  };
}

export function VisualizerLabView({
  initialProblemId,
  solutionsById,
}: VisualizerLabViewProps) {
  const [selectedId, setSelectedId] = useState(getDsaProblemById(initialProblemId).id);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [customArrayText, setCustomArrayText] = useState("2, 7, 11, 19, 25, 34, 48, 63");
  const [customTargetText, setCustomTargetText] = useState("25");
  const [useCustomBs, setUseCustomBs] = useState(false);

  const selectedProblem = getDsaProblemById(selectedId);
  const parsedCustomArr = customArrayText
    .split(/[,\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n))
    .slice(0, 12)
    .sort((a, b) => a - b);
  const parsedCustomTarget = Number(customTargetText);

  const customValid =
    useCustomBs &&
    selectedProblem.id === "bs-canonical" &&
    parsedCustomArr.length >= 3 &&
    Number.isFinite(parsedCustomTarget);

  const displayProblem = customValid
    ? {
        ...selectedProblem,
        initialElements: parsedCustomArr,
        targetDisplay: `Custom Target = ${parsedCustomTarget}`,
      }
    : selectedProblem;

  const activeSolution = customValid
    ? buildCustomBinarySearchSolution(parsedCustomArr, parsedCustomTarget)
    : (solutionsById[selectedProblem.id] ?? null);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-workspace" className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-5" style={{ borderColor: "var(--border-strong)" }}>
          <div>
            <span className="rt-kicker">[04 // ALGORITHM VISUALIZER &amp; PATTERN FLOWCHART]</span>
            <h1 className="font-sans text-3xl font-extrabold uppercase tracking-tight sm:text-4xl" style={{ color: "var(--fg-primary)" }}>
              Algorithm Visualizer &amp; Pattern Flowchart
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--fg-secondary)" }}>
              Watch step-by-step execution synced with live variables and pseudocode, test custom sorted inputs, or trace the Pattern Decision Flowchart.
            </p>
          </div>
          <Link
            href={`/practice?problem=${selectedProblem.id}`}
            className="btn-primary inline-flex min-h-11 items-center gap-2 rounded border px-4 py-2 font-mono-data text-xs font-bold uppercase tracking-wider"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Practice This With AI</span>
          </Link>
        </div>

        {/* Row 1: Compact Question Picker (left) + Selected Question Setup Card (right) */}
        <div className="grid items-stretch gap-5 lg:grid-cols-12">
          <aside className="min-w-0 lg:col-span-5">
            <div className="surface-panel flex h-full flex-col rounded p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider font-mono-data" style={{ color: "var(--accent-primary)" }}>
                Select DSA Question (16)
              </p>
              <div className="max-h-56 flex-1 space-y-1 overflow-y-auto pr-1">
                {DSA_PROBLEM_CATALOG.map((p) => {
                  const active = p.id === selectedProblem.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setUseCustomBs(false);
                        setActiveStepIndex(0);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-left text-xs transition-colors"
                      style={{
                        backgroundColor: active ? "var(--accent-primary-soft)" : "transparent",
                        borderColor: active ? "var(--accent-primary)" : "transparent",
                        color: active ? "var(--accent-primary)" : "var(--fg-primary)",
                      }}
                    >
                      <span className="truncate font-semibold">
                        #{p.order} {p.title}
                      </span>
                      <span
                        className="shrink-0 font-mono-data font-semibold"
                        style={{
                          color: active ? "var(--accent-primary)" : "var(--fg-secondary)",
                        }}
                      >
                        {p.pattern.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Proper Question & Problem Setup Presentation */}
          <section
            aria-labelledby="selected-question-setup"
            className="min-w-0 lg:col-span-7"
          >
            <div className="surface-panel flex h-full flex-col justify-between space-y-3 rounded p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-2.5" style={{ borderColor: "var(--border-subtle)" }}>
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-data text-xs font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>QUESTION #{String(displayProblem.order).padStart(2, "0")} {"//"} {displayProblem.pattern}</span>
                  </div>
                  <h2 id="selected-question-setup" className="mt-0.5 text-lg font-bold sm:text-xl" style={{ color: "var(--fg-primary)" }}>
                    {displayProblem.title}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono-data text-xs">
                  <span className="rounded border px-2 py-0.5 font-semibold" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-well)", color: "var(--fg-primary)" }}>
                    {displayProblem.difficulty}
                  </span>
                  <span className="rounded border px-2 py-0.5 font-semibold" style={{ borderColor: "var(--accent-primary)", backgroundColor: "var(--accent-primary-soft)", color: "var(--accent-primary)" }}>
                    Time {displayProblem.timeComplexity} · Space {displayProblem.spaceComplexity}
                  </span>
                </div>
              </div>

              <p className="text-sm leading-snug" style={{ color: "var(--fg-primary)" }}>
                {displayProblem.prompt}
              </p>

              <div className="grid gap-3 rounded border p-3 sm:grid-cols-2" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-well)" }}>
                <div>
                  <span className="block font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--fg-secondary)" }}>
                    Sample Setup Input
                  </span>
                  <code className="mt-1 block font-mono-data text-xs" style={{ color: "var(--fg-primary)" }}>
                    {displayProblem.inputDisplay}
                  </code>
                  <span className="mt-1 inline-block font-mono-data text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
                    {displayProblem.targetDisplay}
                  </span>
                </div>
                <div>
                  <span className="block font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--fg-secondary)" }}>
                    Step-by-Step Requirements
                  </span>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs" style={{ color: "var(--fg-secondary)" }}>
                    {displayProblem.requiredChecklist.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Row 2: Synchronized Interactive Visualizer + Side-Open Step-by-Step Voice Explainer Bot */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <AlgorithmVisualizer
              problem={displayProblem}
              status="COMPLETED"
              workedSolution={activeSolution}
              showCodeTabs
              activeStepIndex={activeStepIndex}
              onStepIndexChange={setActiveStepIndex}
            />
          </div>

          <div className="min-w-0 lg:col-span-5">
            <QuestionExplainerBot
              problem={displayProblem}
              solution={activeSolution}
              activeStepIndex={activeStepIndex}
              onStepChange={setActiveStepIndex}
              defaultOpen
            />
          </div>
        </div>

        {/* Row 3: Animated Concept Reel + Custom Sorted Playground */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className={selectedProblem.id === "bs-canonical" ? "min-w-0 lg:col-span-7" : "min-w-0 lg:col-span-12"}>
            <AnimatedConceptReel
              title={displayProblem.title}
              frames={displayProblem.animatedConceptReel}
            />
          </div>

          {selectedProblem.id === "bs-canonical" && (
            <div className="surface-panel min-w-0 rounded p-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase" style={{ color: "var(--fg-primary)" }}>
                  <Sliders className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
                  <span>Custom Sorted Input Playground</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomBs((v) => !v);
                    setActiveStepIndex(0);
                  }}
                  className="btn-secondary inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 font-mono-data text-xs font-semibold uppercase"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>{useCustomBs ? "Reset Canonical" : "Run Custom"}</span>
                </button>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="custom-arr" className="mb-1 block text-xs" style={{ color: "var(--fg-secondary)" }}>
                    Sorted numbers (comma-separated)
                  </label>
                  <input
                    id="custom-arr"
                    type="text"
                    value={customArrayText}
                    onChange={(e) => {
                      setCustomArrayText(e.target.value);
                      setUseCustomBs(true);
                      setActiveStepIndex(0);
                    }}
                    className="w-full rounded border px-2.5 py-1.5 text-xs font-mono-data"
                    style={{
                      backgroundColor: "var(--bg-well)",
                      borderColor: "var(--border-strong)",
                      color: "var(--fg-primary)",
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="custom-tgt" className="mb-1 block text-xs" style={{ color: "var(--fg-secondary)" }}>
                    Target
                  </label>
                  <input
                    id="custom-tgt"
                    type="text"
                    inputMode="numeric"
                    value={customTargetText}
                    onChange={(e) => {
                      setCustomTargetText(e.target.value);
                      setUseCustomBs(true);
                      setActiveStepIndex(0);
                    }}
                    className="w-full rounded border px-2.5 py-1.5 text-xs font-mono-data"
                    style={{
                      backgroundColor: "var(--bg-well)",
                      borderColor: "var(--border-strong)",
                      color: "var(--fg-primary)",
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Time & Space Complexity Telemetry Cards */}
        <section className="space-y-4 border-t pt-6" style={{ borderColor: "var(--border-strong)" }} aria-label="Time and Space complexity analysis">
          <ComplexityGraphsCard problem={displayProblem} />
          <VisualizationCardsDeck problem={displayProblem} />
        </section>

        {/* Full-Width Flush AlgoMonster-Style Pattern Decision Flowchart */}
        <div id="flowchart" className="scroll-mt-24 border-t pt-6" style={{ borderColor: "var(--border-strong)" }}>
          <PatternFlowchart />
        </div>
      </main>
    </div>
  );
}
