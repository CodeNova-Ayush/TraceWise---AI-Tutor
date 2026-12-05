"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, ChevronDown, GitBranch, Languages, Layers, PlayCircle, RotateCcw } from "lucide-react";
import Link from "next/link";
import { AlgorithmVisualizer } from "@/components/AlgorithmVisualizer";
import { AnimatedConceptReel } from "@/components/AnimatedConceptReel";
import { ComplexityGraphsCard } from "@/components/ComplexityGraphsCard";
import { LiveOpenAiChatCard } from "@/components/LiveOpenAiChatCard";
import { PatternFlowchart } from "@/components/PatternFlowchart";
import { PracticeHelpDialog } from "@/components/PracticeHelpDialog";
import { QuestionExplainerBot } from "@/components/QuestionExplainerBot";
import { SiteHeader } from "@/components/SiteHeader";
import { TutorWorkspace, type StudioConfidence } from "@/components/TutorWorkspace";
import { UnderstandingReceipt } from "@/components/UnderstandingReceipt";
import { VisualizationCardsDeck } from "@/components/VisualizationCardsDeck";
import { DSA_PROBLEM_CATALOG, getDsaProblemById } from "@/lib/dsa/problems.public";
import type { StudioTabMode } from "@/lib/guide/feature-guide";
import { CONCEPT_CARD_BY_LANG } from "@/lib/tutoring/concept-card.public";
import type { PublicRunSnapshot, TutorLanguage } from "@/types/tutoring";
import "./studio.css";

export function TraceWiseApp({
  initialSnapshot,
  initialTab = "text",
}: {
  initialSnapshot: PublicRunSnapshot;
  initialTab?: StudioTabMode;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [language, setLanguage] = useState<TutorLanguage>(initialSnapshot.language);
  const [pending, setPending] = useState<"submit" | "show_solution" | "reset" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<"none" | "reel" | "visualizer" | "complexity" | "flowchart">("none");
  const [reportStepIndex, setReportStepIndex] = useState(0);
  const lock = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const reqGenRef = useRef(0);
  const main = useRef<HTMLElement>(null);

  const activeProblem = getDsaProblemById(snapshot.problemId || "bs-canonical");
  const isOfficialBs = activeProblem.id === "bs-canonical";
  const card = CONCEPT_CARD_BY_LANG[language];
  const complete = snapshot.status === "COMPLETED";
  const hi = language === "hi";

  useEffect(() => {
    setSnapshot(initialSnapshot);
    setLanguage(initialSnapshot.language);
  }, [initialSnapshot]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function update(
    action: "submit" | "show_solution" | "reset",
    message = "",
    confidence?: StudioConfidence,
    nextProblemId?: string,
  ) {
    if (action !== "reset" && (lock.current || complete)) return false;

    if (action === "reset") {
      abortRef.current?.abort();
    }

    const gen = ++reqGenRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    lock.current = true;
    setPending(action);
    setError(null);
    const targetProblemId = nextProblemId ?? activeProblem.id;
    try {
      const res = await fetch(action === "reset" ? "/api/runs" : "/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(
          action === "reset"
            ? { language, problemId: targetProblemId }
            : {
                runId: snapshot.runId,
                problemId: activeProblem.id,
                revision: snapshot.revision,
                runToken: snapshot.runToken,
                action,
                message,
                language,
                confidence,
              },
        ),
      });
      const data = await res.json();
      if (gen !== reqGenRef.current) return false;
      if (!res.ok) {
        setError(data.error || "Could not update your run. Try again.");
        return false;
      }
      setSnapshot(data as PublicRunSnapshot);
      if (data.status === "COMPLETED" || action === "reset") {
        requestAnimationFrame(() => main.current?.focus());
      }
      return true;
    } catch (err) {
      if (gen !== reqGenRef.current || (err instanceof Error && err.name === "AbortError")) {
        return false;
      }
      setError("Could not reach the server. Your draft is still here. Try again.");
      return false;
    } finally {
      if (gen === reqGenRef.current) {
        lock.current = false;
        setPending(null);
      }
    }
  }

  const modeLabel =
    snapshot.providerMode === "gemini"
      ? "LIVE · GEMINI AI"
      : snapshot.providerMode === "mistral"
        ? "LIVE · MISTRAL AI"
        : snapshot.providerMode === "openrouter"
          ? "LIVE · OPENROUTER AI"
          : "FALLBACK · CONCEPT CARD";

  return (
    <>
      <SiteHeader />
      <main className="studio-shell" ref={main} tabIndex={-1} id="main-workspace">
        <div className="studio-masthead">
          <div>
            <span className="rt-kicker">
              [#{String(activeProblem.order).padStart(2, "0")} {"//"} {activeProblem.pattern.toUpperCase()}]
            </span>
            <h1 className="font-display">Reasoning Studio</h1>
            <p>
              {activeProblem.title} <span aria-hidden="true">/</span>{" "}
              {isOfficialBs ? "Official Concept Card Practice" : `${activeProblem.difficulty} · ${activeProblem.timeComplexity}`}
            </p>
          </div>

          <div className="studio-actions">
            <span className="studio-mode">{modeLabel}</span>

            <label className="sr-only" htmlFor="studio-problem-select">
              Switch DSA problem
            </label>
            <select
              id="studio-problem-select"
              value={activeProblem.id}
              disabled={!!pending}
              onChange={(e) => void update("reset", "", undefined, e.target.value)}
              className="min-h-11 rounded border px-2.5 py-1.5 font-mono-data text-xs font-semibold"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-panel)",
                color: "var(--fg-primary)",
                maxWidth: "16rem",
              }}
            >
              {DSA_PROBLEM_CATALOG.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.order} {p.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!!pending}
              aria-label={hi ? "Switch tutoring language to English" : "Switch tutoring language to Hindi"}
              onClick={() => setLanguage(hi ? "en" : "hi")}
            >
              <Languages />
              {hi ? "हिन्दी" : "English"}
            </button>
            <PracticeHelpDialog />
            {(snapshot.learnerTurns > 0 || error || pending === "submit") && (
              <button type="button" disabled={pending === "reset"} onClick={() => void update("reset")}>
                <RotateCcw />
                Reset Run
              </button>
            )}
          </div>
        </div>

        {snapshot.fallbackNotice && (
          <p
            role="status"
            className="mb-4 rounded border px-3 py-2 font-mono-data text-xs font-medium"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-well)",
              color: "var(--fg-secondary)",
            }}
          >
            {snapshot.fallbackNotice}
          </p>
        )}

        {complete && snapshot.receipt ? (
          <div className="space-y-6">
            {error && (
              <p role="alert" className="studio-error">
                {error}
              </p>
            )}
            <UnderstandingReceipt
              receipt={snapshot.receipt}
              workedSolution={snapshot.workedSolution}
              turns={snapshot.turns}
              language={language}
              onStartNewRun={() => void update("reset")}
              isResetting={pending === "reset"}
            />
            <LiveOpenAiChatCard
              problem={activeProblem}
              language={language}
              providerBadge={
                snapshot.providerMode === "gemini"
                  ? "GEMINI AI"
                  : snapshot.providerMode === "mistral"
                    ? "MISTRAL AI"
                    : snapshot.providerMode === "openrouter"
                      ? "OPENROUTER"
                      : "FALLBACK"
              }
              compact
            />
            {snapshot.workedSolution && (
              <>
                <div className="grid items-start gap-6 lg:grid-cols-12">
                  <div className="min-w-0 lg:col-span-7">
                    <AlgorithmVisualizer
                      problem={activeProblem}
                      status={snapshot.status}
                      workedSolution={snapshot.workedSolution}
                      learnerClaimedTrace={snapshot.learnerClaimedTrace}
                      activeStepIndex={reportStepIndex}
                      onStepIndexChange={setReportStepIndex}
                    />
                  </div>
                  <div className="min-w-0 lg:col-span-5">
                    <QuestionExplainerBot
                      problem={activeProblem}
                      solution={snapshot.workedSolution}
                      activeStepIndex={reportStepIndex}
                      onStepChange={setReportStepIndex}
                      defaultOpen
                    />
                  </div>
                </div>
                <ComplexityGraphsCard problem={activeProblem} />
                <VisualizationCardsDeck problem={activeProblem} />
              </>
            )}
          </div>
        ) : (
          <>
            <section className="studio-exercise" aria-labelledby="exercise-title">
              <div>
                <h2 id="exercise-title">{hi && isOfficialBs ? "अभ्यास" : "Practice Exercise"}</h2>
                <p>{isOfficialBs ? card.practicePrompt : activeProblem.prompt}</p>
                <p className="font-mono-data text-xs" style={{ color: "var(--fg-secondary)" }}>
                  Input: {activeProblem.inputDisplay}
                </p>
                <details>
                  <summary>{hi ? "उत्तर में क्या शामिल करें" : "What to include"}</summary>
                  <ul>
                    {(isOfficialBs ? card.requiredChecklist : activeProblem.requiredChecklist).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              </div>
              <figure>
                <figcaption>
                  <span>{isOfficialBs ? "Sorted array (neutral)" : activeProblem.pattern}</span>
                  <span>{activeProblem.targetDisplay}</span>
                </figcaption>
                <ol
                  aria-label="Practice input structure with zero-based indices"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(Math.max(activeProblem.initialElements.length, 4), 9)}, minmax(0, 1fr))`,
                  }}
                >
                  {activeProblem.initialElements.slice(0, 9).map((value, i) => (
                    <li key={i} aria-label={`Index ${i}, value ${value}`}>
                      <b>{value}</b>
                      <small>{i}</small>
                    </li>
                  ))}
                </ol>
              </figure>
            </section>

            <TutorWorkspace
              key={`${snapshot.runId}-${activeProblem.id}-${initialTab}`}
              snapshot={{ ...snapshot, language }}
              initialTab={initialTab}
              isSubmitting={!!pending}
              errorMessage={error}
              onSubmitAttempt={(text, confidence) => update("submit", text, confidence)}
              onShowSolution={() => void update("show_solution")}
            />

            {/* Flagship Studio Tool Drawers: Concept Reel, Safe Visualizer, Pattern Flowchart */}
            <section className="mt-6 border-t pt-5" style={{ borderColor: "var(--border-strong)" }} aria-label="Studio visual tools">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawer((d) => (d === "reel" ? "none" : "reel"))}
                    aria-expanded={drawer === "reel"}
                    className="btn-secondary inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 font-mono-data text-xs font-semibold uppercase"
                  >
                    <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Concept Reel & Intuition</span>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawer((d) => (d === "visualizer" ? "none" : "visualizer"))}
                    aria-expanded={drawer === "visualizer"}
                    className="btn-secondary inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 font-mono-data text-xs font-semibold uppercase"
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Structure View (Safe)</span>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawer((d) => (d === "complexity" ? "none" : "complexity"))}
                    aria-expanded={drawer === "complexity"}
                    className="btn-secondary inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 font-mono-data text-xs font-semibold uppercase"
                  >
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Time/Space Graphs &amp; Cards</span>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawer((d) => (d === "flowchart" ? "none" : "flowchart"))}
                    aria-expanded={drawer === "flowchart"}
                    className="btn-secondary inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 font-mono-data text-xs font-semibold uppercase"
                  >
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pattern Decision Flowchart</span>
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <Link
                  href={`/visualizer?problem=${activeProblem.id}`}
                  className="font-mono-data text-xs font-bold uppercase underline underline-offset-4"
                  style={{ color: "var(--accent-primary)" }}
                >
                  Open Full Visualizer Lab →
                </Link>
              </div>

              {drawer === "reel" && (
                <div className="mt-4">
                  <AnimatedConceptReel title={activeProblem.title} frames={activeProblem.animatedConceptReel} />
                </div>
              )}

              {drawer === "visualizer" && (
                <div className="mt-4">
                  <AlgorithmVisualizer
                    problem={activeProblem}
                    status={snapshot.status}
                    workedSolution={null}
                    learnerClaimedTrace={snapshot.learnerClaimedTrace}
                  />
                </div>
              )}

              {drawer === "complexity" && (
                <div className="mt-4 space-y-4">
                  <ComplexityGraphsCard problem={activeProblem} />
                  <VisualizationCardsDeck problem={activeProblem} />
                </div>
              )}

              {drawer === "flowchart" && (
                <div className="mt-4">
                  <PatternFlowchart />
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
