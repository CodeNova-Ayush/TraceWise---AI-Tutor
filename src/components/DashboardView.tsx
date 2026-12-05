"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DSA_PROBLEM_CATALOG, getDsaProblemById } from "@/lib/dsa/problems.public";
import type { PublicRunSnapshot } from "@/types/tutoring";
import { CONCEPT_CARD_BY_LANG } from "@/lib/tutoring/concept-card.public";
import { chapters, useReadingProgress } from "@/lib/tutoring/reading-progress";
import { SiteHeader } from "./SiteHeader";

export function DashboardView({
  snapshot,
  primaryProvider = "gemini",
}: {
  snapshot: PublicRunSnapshot | null;
  primaryProvider?: "gemini" | "mistral" | "openrouter" | "fallback";
}) {
  const { read } = useReadingProgress();
  const card = CONCEPT_CARD_BY_LANG.en;
  const activeProblem = getDsaProblemById(snapshot?.problemId || "bs-canonical");
  const isOfficialBs = activeProblem.id === "bs-canonical";
  const completed = snapshot?.status === "COMPLETED";
  const status = completed ? "Completed" : snapshot?.learnerTurns ? "In progress" : "Not started";
  const effectiveMode = snapshot && snapshot.learnerTurns > 0 ? snapshot.providerMode : primaryProvider;
  const providerLabel =
    effectiveMode === "gemini"
      ? "LIVE · GEMINI-3.5-FLASH-LITE"
      : effectiveMode === "mistral"
        ? "LIVE · MISTRAL AI"
        : effectiveMode === "openrouter"
          ? "LIVE · OPENROUTER AI"
          : "FALLBACK · CONCEPT-CARD ENGINE";

  return (
    <>
      <SiteHeader />
      <main className="field-page" id="main-workspace">
        <div className="dashboard-top">
          <span className="rt-kicker">[02 // SESSION CONTROL] · {providerLabel}</span>
          <h1 className="field-title">Your learning dashboard</h1>
          <p className="field-intro">
            {completed
              ? "Your report is ready. Revisit the reasoning, cognitive map, code lab, and trace replay from this run."
              : snapshot?.learnerTurns
                ? `Active run on ${activeProblem.title}. Pick up from your latest explanation.`
                : "Start with the official Binary Search Concept Card, switch across 16 DSA problems, or launch the studio."}
          </p>
        </div>

        <div className="dash-body">
          <section className="dash-session">
            <h2>
              <span>#{String(activeProblem.order).padStart(2, "0")} {activeProblem.title}</span>
            </h2>
            <p className="field-intro">
              {isOfficialBs ? card.learningObjective : activeProblem.prompt}
            </p>
            <div className="field-actions">
              <Link className="field-cta" href={`/practice?problem=${activeProblem.id}`}>
                {completed ? "Open Understanding Report" : snapshot?.learnerTurns ? "Continue Learning" : "Start Practice"}{" "}
                <ArrowRight size={17} />
              </Link>
              <Link href="/problems">16 DSA Sheet</Link>
              <Link href={`/visualizer?problem=${activeProblem.id}`}>Visualizer Lab</Link>
              <Link href="/learn">Concept Card</Link>
            </div>

            <h3 className="mt-8 mb-3 font-mono-data text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent-primary)" }}>
              [REQUIRED REASONING CHECKLIST]
            </h3>
            <ul className="list-disc pl-5 space-y-2 text-sm">
              {(isOfficialBs ? card.requiredChecklist : activeProblem.requiredChecklist).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h3 className="mt-8 mb-3 font-mono-data text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent-primary)" }}>
              [INTEGRATED WORKSPACE TOOLS]
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-sm" style={{ color: "var(--fg-secondary)" }}>
              <li><strong>Cognitive Reasoning Map:</strong> Interactive 11-skill dependency map linked directly to verbatim session evidence.</li>
              <li><strong>Sandboxed Code Lab:</strong> Browser Web Worker JS execution with sample test assertions per problem.</li>
              <li><strong>Visualizer & Pattern Flowchart:</strong> Synchronized variable/pseudocode step player and 9-pattern decision tree across all {DSA_PROBLEM_CATALOG.length} problems.</li>
            </ul>
          </section>

          <section className="dash-session">
            <h2>This session</h2>
            <dl>
              {Object.entries({
                "Active Problem": `#${activeProblem.order} ${activeProblem.title}`,
                "Run status": status,
                "Card sections marked read": `${read.length} / ${chapters.length}`,
                "Learner turns": `${snapshot?.learnerTurns ?? 0} / 3`,
                "Progressive hints": `${snapshot?.hintsUsed ?? 0} / ${snapshot?.clarificationUsed ? 1 : 2}`,
                "Neutral clarification": snapshot?.clarificationUsed ? "Used" : "Unused",
                ...(snapshot?.receipt ? { Understanding: snapshot.receipt.understandingLabel } : {}),
              }).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="demo-disclosure">
              <span />
              {providerLabel}
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
