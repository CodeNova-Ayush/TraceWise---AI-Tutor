"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Target } from "lucide-react";
import { PRACTICE_ARRAY, PRACTICE_TARGET } from "@/lib/tutoring/concept-card.public";
import type {
  CanonicalSolutionPayload,
  LearnerClaimedTrace,
  RunStatus,
  TutorLanguage,
} from "@/types/tutoring";

interface BinarySearchVisualizerProps {
  status: RunStatus;
  language: TutorLanguage;
  workedSolution: CanonicalSolutionPayload | null;
  learnerClaimedTrace: LearnerClaimedTrace;
}

export function BinarySearchVisualizer({
  status,
  language,
  workedSolution,
  learnerClaimedTrace,
}: BinarySearchVisualizerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const steps = workedSolution?.steps ?? [];
  const hasWalkthrough = steps.length > 0;
  const activeStep = hasWalkthrough ? steps[Math.min(stepIndex, steps.length - 1)] : null;

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [workedSolution]);

  useEffect(() => {
    if (!isPlaying || !hasWalkthrough) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying, hasWalkthrough, steps.length]);

  const hasLearnerMarks =
    status === "ACTIVE" &&
    (learnerClaimedTrace.claimedMids.length > 0 ||
      learnerClaimedTrace.initialLow !== undefined ||
      learnerClaimedTrace.initialHigh !== undefined);

  return (
    <section aria-labelledby="visualizer-heading" className="surface-panel rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="visualizer-heading" className="text-base font-semibold" style={{ color: "var(--fg-primary)" }}>
          {language === "hi" ? "अभ्यास ऐरे विज़ुअलाइज़र" : "Practice Array Visualizer"}
        </h2>
        <div
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold font-mono-data"
          style={{
            backgroundColor: "var(--accent-primary-soft)",
            borderColor: "var(--border-subtle)",
            color: "var(--accent-primary)",
          }}
        >
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Target = {PRACTICE_TARGET}</span>
        </div>
      </div>

      {/* Zero-based array cells — neutral until authorized */}
      <div
        className="grid grid-cols-9 gap-1 sm:gap-1.5"
        role="group"
        aria-label="Sorted practice array with zero-based indices 0 through 8"
      >
        {PRACTICE_ARRAY.map((val, idx) => {
          let cellBg = "var(--bg-well)";
          let cellBorder = "var(--border-subtle)";
          let cellFg = "var(--fg-primary)";
          let cellOpacity = 1;
          let badge: string | null = null;
          let badgeColor = "var(--fg-secondary)";

          if (activeStep) {
            const inRange = idx >= activeStep.low && idx <= activeStep.high;
            const isMid = idx === activeStep.mid;
            const isFound = isMid && activeStep.value === PRACTICE_TARGET;

            if (!inRange) {
              cellOpacity = 0.34;
            } else {
              cellBorder = "var(--border-strong)";
            }

            if (isFound) {
              cellBg = "var(--accent-primary)";
              cellBorder = "var(--accent-primary)";
              cellFg = "var(--accent-primary-fg)";
              badge = "FOUND";
              badgeColor = "var(--accent-primary)";
            } else if (isMid) {
              cellBg = "var(--accent-amber-soft)";
              cellBorder = "var(--accent-amber)";
              badge = "mid";
              badgeColor = "var(--accent-amber)";
            } else if (idx === activeStep.low && idx === activeStep.high) {
              badge = "L/H";
              badgeColor = "var(--fg-primary)";
            } else if (idx === activeStep.low) {
              badge = "low";
              badgeColor = "var(--accent-teal)";
            } else if (idx === activeStep.high) {
              badge = "high";
              badgeColor = "var(--accent-teal)";
            }
          } else if (hasLearnerMarks) {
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
            <div
              key={idx}
              className="flex flex-col items-center gap-1 transition-opacity duration-200"
              style={{ opacity: cellOpacity }}
            >
              <span className="text-xs font-mono-data" style={{ color: "var(--fg-secondary)" }}>
                {idx}
              </span>
              <div
                className="flex h-11 w-full items-center justify-center rounded-lg border text-sm font-semibold font-mono-data transition-colors duration-200"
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
          );
        })}
      </div>

      {/* Caption / Synchronized Solution Playback */}
      {!hasWalkthrough ? (
        <p
          className="mt-3 border-t pt-3 text-sm leading-relaxed text-pretty"
          style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
        >
          {status === "COMPLETED"
            ? language === "hi"
              ? "आपने बिना समाधान देखे अपने स्वयं के तर्क से ट्रेस सफलतापूर्वक पूरा किया।"
              : "Completed via your own demonstrated reasoning without requiring the worked solution."
            : hasLearnerMarks
              ? language === "hi"
                ? "सक्रिय सत्र: केवल आपके द्वारा बताए गए इंडेक्स चिह्नित हैं (कोई अतिरिक्त संकेत नहीं)।"
                : "Active run: showing only positions you have mentioned. No hints are revealed visually."
              : language === "hi"
                ? "सक्रिय सत्र: 0-आधारित इंडेक्स (0 से 8) के साथ तटस्थ ऐरे। समाधान दिखाए जाने तक कोई संकेत नहीं दिखाया जाएगा।"
                : "Active run: neutral 0-based array (indices 0–8). Visual pointers remain neutral until\u00A0authorized."}
        </p>
      ) : (
        <div
          className="mt-4 space-y-2.5 border-t pt-3.5"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold font-mono-data" style={{ color: "var(--accent-primary)" }}>
              Iteration {activeStep?.iteration} of {steps.length} · low={activeStep?.low}, high={activeStep?.high}, mid={activeStep?.mid} (val={activeStep?.value})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                disabled={stepIndex === 0}
                className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40"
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
                  setStepIndex((i) => Math.min(steps.length - 1, i + 1));
                }}
                disabled={stepIndex >= steps.length - 1}
                className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40"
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
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-data"
            style={{ color: "var(--fg-secondary)" }}
          >
            <span>
              Compare: array[{activeStep?.mid}] ({activeStep?.value}) vs target ({PRACTICE_TARGET})
            </span>
            <span>
              Result: Index {workedSolution?.finalIndex} · {workedSolution?.inspections} inspected
            </span>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--fg-primary)" }}>
            {activeStep?.decision}
          </p>
        </div>
      )}
    </section>
  );
}
