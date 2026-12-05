"use client";

import Link from "next/link";
import { BookOpen, CheckSquare, ChevronDown, ExternalLink } from "lucide-react";
import { type DsaProblemSpec, getDsaProblemById } from "@/lib/dsa/problems.public";
import { CONCEPT_CARD_BY_LANG } from "@/lib/tutoring/concept-card.public";
import type { TutorLanguage } from "@/types/tutoring";

interface ConceptCardPanelProps {
  language: TutorLanguage;
  problem?: DsaProblemSpec;
}

export function ConceptCardPanel({ language, problem }: ConceptCardPanelProps) {
  const activeProblem = problem ?? getDsaProblemById("bs-canonical");
  const isCanonicalBs = activeProblem.id === "bs-canonical";
  const card = CONCEPT_CARD_BY_LANG[language];

  const promptText = isCanonicalBs ? card.practicePrompt : activeProblem.prompt;
  const checklist = isCanonicalBs ? card.requiredChecklist : activeProblem.requiredChecklist;

  return (
    <div className="space-y-4">
      {/* Practice Challenge Specification */}
      <section aria-labelledby="practice-task-heading" className="surface-panel rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 shrink-0" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
            <h1 id="practice-task-heading" className="font-display text-2xl font-semibold leading-tight" style={{ color: "var(--fg-primary)" }}>
              {isCanonicalBs
                ? language === "hi"
                  ? "अभ्यास कार्य"
                  : "Practice Exercise"
                : activeProblem.title}
            </h1>
          </div>
          <span
            className="shrink-0 rounded-md border px-2.5 py-0.5 text-xs font-semibold font-mono-data"
            style={{
              backgroundColor: "var(--bg-well)",
              borderColor: "var(--border-subtle)",
              color: "var(--fg-primary)",
            }}
          >
            {isCanonicalBs ? "0-based" : activeProblem.difficulty}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed sm:text-[15px]" style={{ color: "var(--fg-primary)" }}>
          {promptText}
        </p>

        <p className="mt-4 text-xs font-semibold uppercase tracking-wider font-mono-data" style={{ color: "var(--fg-secondary)" }}>
          {language === "hi" && isCanonicalBs ? "आपके उत्तर में शामिल होना चाहिए:" : "Your explanation should include:"}
        </p>
        <ul className="mt-2 space-y-1.5 text-sm" style={{ color: "var(--fg-secondary)" }}>
          {checklist.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Collapsible Concept Card / Pattern Intuition */}
      <details className="group surface-panel rounded-2xl">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3.5 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" style={{ color: "var(--accent-teal)" }} aria-hidden="true" />
            <span>{isCanonicalBs ? card.title : `${activeProblem.pattern} · Concept Guide`}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: "var(--fg-secondary)" }}>
            <span>{language === "hi" && isCanonicalBs ? "नोट्स देखें / छिपाएँ" : "Toggle notes"}</span>
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </span>
        </summary>
        <div
          className="space-y-3.5 border-t px-5 py-4 text-sm leading-relaxed"
          style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
        >
          {isCanonicalBs ? (
            <>
              <div>
                <p className="font-semibold" style={{ color: "var(--fg-primary)" }}>
                  {language === "hi" ? "यह कैसे काम करता है?" : "Algorithm Steps"}
                </p>
                <ol className="mt-1.5 space-y-1">
                  {card.howItWorks.map((line, i) => (
                    <li key={i} className="font-mono-data text-xs" style={{ color: "var(--fg-primary)" }}>
                      {line}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="font-semibold" style={{ color: "var(--fg-primary)" }}>
                  {language === "hi" ? "मुख्य बिंदु" : "Important Properties"}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                  {card.importantPoints.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-semibold" style={{ color: "var(--fg-primary)" }}>
                  Pattern Intuition ({activeProblem.pattern})
                </p>
                <p className="mt-1 text-sm">{activeProblem.intuitionConcept}</p>
              </div>
              <div>
                <p className="font-semibold" style={{ color: "var(--fg-primary)" }}>
                  Complexity Target
                </p>
                <p className="mt-1 font-mono-data text-xs" style={{ color: "var(--fg-primary)" }}>
                  Time: {activeProblem.timeComplexity} · Space: {activeProblem.spaceComplexity}
                </p>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
            <Link
              href="/learn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: "var(--accent-primary)" }}
            >
              <span>Concept Guide</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href={`/visualizer?problem=${activeProblem.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: "var(--accent-primary)" }}
            >
              <span>Open Visualizer Lab</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </details>
    </div>
  );
}
