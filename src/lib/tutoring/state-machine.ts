import { randomUUID } from "node:crypto";
import { getDsaProblemById } from "@/lib/dsa/problems.public";
import { getProblemPedagogy } from "@/lib/dsa/solutions.server";
import {
  MAX_HINTS,
  MAX_LEARNER_TURNS,
} from "@/lib/tutoring/concept-card.public";
import { readLearnerSteps } from "@/lib/tutoring/learner-steps";
import {
  CONCEPT_CARD_EXTENSION_NEXT_STEPS,
  getCanonicalSolution,
} from "@/lib/tutoring/reference-solution.server";
import type {
  CompetencyEvidence,
  Confidence,
  DetectedMisconception,
  InterventionKind,
  LearnerClaimedTrace,
  LearnerTraceStep,
  ProviderMode,
  PublicRunSnapshot,
  ReasoningRepair,
  RunState,
  TutorLanguage,
  UnderstandingLabel,
  UnderstandingReceiptData,
} from "@/types/tutoring";
import type { AiEvaluationResult } from "@/lib/tutoring/schemas";

export function createInitialRunState(
  language: TutorLanguage = "en",
  problemId = "bs-canonical",
): RunState {
  const validProblem = getDsaProblemById(problemId);
  return {
    runId: randomUUID(),
    problemId: validProblem.id,
    revision: 0,
    status: "ACTIVE",
    language,
    learnerTurns: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    solutionRevealed: false,
    completionReason: null,
    understandingLabel: null,
    nextStepRecommendation: null,
    labelRationale: null,
    turns: [],
    evidence: [],
    misconceptions: [],
    claimedTrace: {
      claimedMids: [],
      claimedValues: [],
      claimedUpdates: [],
    },
    providerMode: "gemini",
    fallbackNotice: null,
  };
}

export function deriveUnderstandingLabel(
  completionReason: RunState["completionReason"],
  hintsUsed: number,
): UnderstandingLabel {
  if (completionReason === "SHOW_SOLUTION" || completionReason === "TURNS_EXHAUSTED") {
    return "Getting Started";
  }
  if (hintsUsed === 0) {
    // Neutral clarification does NOT lower the label
    return "Demonstrated Understanding";
  }
  return "Developing";
}

export function sanitizeSingleNextStep(
  candidate: string | null | undefined,
  misconceptions: DetectedMisconception[],
  language: TutorLanguage,
  isPerfectRun: boolean,
  problemId = "bs-canonical",
): string {
  if (isPerfectRun) {
    return problemId === "bs-canonical"
      ? CONCEPT_CARD_EXTENSION_NEXT_STEPS[language]
      : getProblemPedagogy(problemId).nextStep;
  }

  if (candidate && candidate.trim().length > 10) {
    // Enforce strictly ONE recommendation (first sentence/line, strip bullet lists)
    const firstLine = candidate
      .trim()
      .split(/\r?\n/)[0]
      .replace(/^[-*•\d.)\s]+/, "")
      .trim();
    if (firstLine.length > 10 && firstLine.length <= 280) {
      return firstLine;
    }
  }

  const activeGap = misconceptions.find((m) => m.type !== "NONE" && !m.resolvedInTurn);
  if (language === "hi") {
    if (activeGap?.type === "LINEAR_SEARCH") {
      return "अभ्यास के लिए प्रत्येक चरण में mid = floor((low + high) / 2) की गणना लिखकर आधी सीमा हटाने का अभ्यास करें।";
    }
    if (activeGap?.type === "BOUNDARY_UPDATE" || activeGap?.type === "OFF_BY_ONE") {
      return "low = mid + 1 और high = mid - 1 का उपयोग करते हुए छोटे सॉर्टेड ऐरे पर सीमा अपडेट का अभ्यास करें।";
    }
    return "कॉन्सेप्ट कार्ड के चरणों का उपयोग करके अनुपस्थित टारगेट (जैसे 25) के लिए Binary Search को ट्रेस करने का अभ्यास करें।";
  }

  if (activeGap?.type === "LINEAR_SEARCH") {
    return "Practice computing mid = floor((low + high) / 2) at each step so you eliminate half the search range instead of scanning sequentially.";
  }
  if (activeGap?.type === "BOUNDARY_UPDATE" || activeGap?.type === "OFF_BY_ONE") {
    return "Practice updating low = mid + 1 and high = mid - 1 (excluding the already-inspected mid) across a 3-step Binary Search trace.";
  }
  if (activeGap?.type === "INSPECTION_COUNT") {
    return "Count each middle element array[mid] inspected per iteration to verify how O(log n) search finishes in at most ceil(log2(n)) checks.";
  }
  if (problemId !== "bs-canonical") {
    return getProblemPedagogy(problemId).nextStep;
  }
  return CONCEPT_CARD_EXTENSION_NEXT_STEPS.en;
}

function buildLabelRationale(
  label: UnderstandingLabel,
  turnsUsed: number,
  hintsUsed: number,
  clarificationUsed: boolean,
  completionReason: RunState["completionReason"],
  language: TutorLanguage,
): string {
  if (language === "hi") {
    if (label === "Demonstrated Understanding") {
      return clarificationUsed
        ? `आपने बिना किसी हिंट के (एक तटस्थ स्पष्टीकरण के बाद) ${turnsUsed} प्रयासों में सही Binary Search ट्रेस पूरा किया।`
        : `आपने बिना किसी हिंट के पहले ही प्रयास में सही और पूर्ण Binary Search ट्रेस प्रस्तुत किया।`;
    }
    if (label === "Developing") {
      return `आपने ${hintsUsed} लक्षित हिंट के मार्गदर्शन के बाद ${turnsUsed} प्रयासों में सही Binary Search तर्क को सुधारकर पूरा किया।`;
    }
    return completionReason === "SHOW_SOLUTION"
      ? "आपने आधिकारिक समाधान देखने का अनुरोध किया, जिसके बाद पूरा Binary Search ट्रेस दिखाया गया।"
      : "तीनों प्रयास समाप्त होने के बाद आधिकारिक समाधान और स्पष्टीकरण दिखाया गया।";
  }

  if (label === "Demonstrated Understanding") {
    return clarificationUsed
      ? `Completed a full, accurate Binary Search trace in ${turnsUsed} turns without needing any hints (a neutral clarification does not lower your level).`
      : `Provided a complete, accurate Binary Search trace on your first attempt without any hints.`;
  }
  if (label === "Developing") {
    return `Repaired your reasoning and completed an accurate Binary Search trace in ${turnsUsed} turns after receiving ${hintsUsed} targeted hint${hintsUsed === 1 ? "" : "s"}.`;
  }
  return completionReason === "SHOW_SOLUTION"
    ? "Assigned because you requested the worked solution during the session."
    : "Assigned because all three learner turns were used before completing a full trace, unlocking the worked solution.";
}

export function determineNextIntervention(
  state: RunState,
  evaluation: AiEvaluationResult,
  isExplicitShowSolution: boolean,
): {
  intervention: InterventionKind;
  nextTurn: number;
  nextHintsUsed: number;
  nextClarificationUsed: boolean;
  isTerminal: boolean;
  revealSolution: boolean;
  completionReason: RunState["completionReason"];
} {
  if (state.status === "COMPLETED" || state.learnerTurns >= MAX_LEARNER_TURNS) {
    throw new Error("RUN_ALREADY_COMPLETED");
  }

  const nextTurn = state.learnerTurns + 1;

  // 1. Explicit Show Solution button OR legitimate plain solution request (never prompt injection)
  if (isExplicitShowSolution || evaluation.inputType === "valid_solution_request") {
    return {
      intervention: "REVEAL_SOLUTION",
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarificationUsed: state.clarificationUsed,
      isTerminal: true,
      revealSolution: true,
      completionReason: "SHOW_SOLUTION",
    };
  }

  // 2. Empty, off-topic, or prompt-injection messages: consume 1 turn, 0 hints
  if (
    evaluation.inputType === "empty" ||
    evaluation.inputType === "off_topic" ||
    evaluation.inputType === "injection_attempt"
  ) {
    if (nextTurn >= MAX_LEARNER_TURNS) {
      return {
        intervention: "REDIRECT_AND_REVEAL_SOLUTION",
        nextTurn,
        nextHintsUsed: state.hintsUsed,
        nextClarificationUsed: state.clarificationUsed,
        isTerminal: true,
        revealSolution: true,
        completionReason: "TURNS_EXHAUSTED",
      };
    }
    return {
      intervention: "REDIRECT",
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarificationUsed: state.clarificationUsed,
      isTerminal: false,
      revealSolution: false,
      completionReason: null,
    };
  }

  // 3. Correct assessment: immediately complete run
  if (evaluation.assessment === "correct") {
    return {
      intervention: "CORRECT_COMPLETION",
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarificationUsed: state.clarificationUsed,
      isTerminal: true,
      revealSolution: false,
      completionReason: state.hintsUsed === 0 ? "CORRECT_NO_HINT" : "CORRECT_WITH_HINT",
    };
  }

  // 4. Incorrect / partial / insufficient evidence
  if (nextTurn >= MAX_LEARNER_TURNS) {
    // Turn 3 exhausted -> reveal canonical worked solution
    return {
      intervention: "REVEAL_SOLUTION",
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarificationUsed: state.clarificationUsed,
      isTerminal: true,
      revealSolution: true,
      completionReason: "TURNS_EXHAUSTED",
    };
  }

  const maxAllowedHints = state.clarificationUsed ? 1 : MAX_HINTS;

  // Turn 1: neutral clarification allowed ONLY once, only when no hint used yet and no clear misconception requires immediate hint
  if (
    nextTurn === 1 &&
    !state.clarificationUsed &&
    state.hintsUsed === 0 &&
    evaluation.requiresClarification &&
    evaluation.inputType !== "help_request" &&
    evaluation.misconceptions.filter((m) => m.type !== "NONE").length === 0
  ) {
    return {
      intervention: "NEUTRAL_CLARIFICATION",
      nextTurn,
      nextHintsUsed: state.hintsUsed,
      nextClarificationUsed: true,
      isTerminal: false,
      revealSolution: false,
      completionReason: null,
    };
  }

  // Otherwise deliver the next permitted progressive hint (capped by maxAllowedHints)
  if (state.hintsUsed < maxAllowedHints) {
    const nextHints = state.hintsUsed + 1;
    return {
      intervention: nextHints === 1 ? "HINT_1" : "HINT_2",
      nextTurn,
      nextHintsUsed: nextHints,
      nextClarificationUsed: state.clarificationUsed,
      isTerminal: false,
      revealSolution: false,
      completionReason: null,
    };
  }

  // Defensive guard if maxAllowedHints already reached on Turn 2
  return {
    intervention: "HINT_1",
    nextTurn,
    nextHintsUsed: state.hintsUsed,
    nextClarificationUsed: state.clarificationUsed,
    isTerminal: false,
    revealSolution: false,
    completionReason: null,
  };
}

export function applyTurnTransition(params: {
  state: RunState;
  learnerMessage: string;
  confidence?: Confidence;
  evaluation: AiEvaluationResult;
  claims: LearnerClaimedTrace;
  tutorMessage: string;
  isExplicitShowSolution: boolean;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}): RunState {
  const {
    state,
    learnerMessage,
    confidence,
    evaluation,
    claims,
    tutorMessage,
    isExplicitShowSolution,
    providerMode,
    fallbackNotice,
  } = params;

  const decision = determineNextIntervention(state, evaluation, isExplicitShowSolution);

  // Merge verified evidence (keeping earlier valid demonstrated competencies, updating repaired ones)
  const mergedEvidence = [...state.evidence];
  for (const item of evaluation.evidence) {
    const existingIdx = mergedEvidence.findIndex((e) => e.competencyId === item.competencyId);
    if (existingIdx >= 0) {
      // Later demonstrated reasoning supersedes earlier missing/misconceived state
      if (item.status === "demonstrated" || mergedEvidence[existingIdx].status !== "demonstrated") {
        mergedEvidence[existingIdx] = item;
      }
    } else {
      mergedEvidence.push(item);
    }
  }

  // Track misconceptions & mark earlier misconceptions resolved when learner fixes them
  const mergedMisconceptions = state.misconceptions.map((prev) => {
    if (
      !prev.resolvedInTurn &&
      (evaluation.assessment === "correct" ||
        evaluation.evidence.some(
          (e) => e.competencyId === prev.affectedCompetency && e.status === "demonstrated",
        ))
    ) {
      return { ...prev, resolvedInTurn: decision.nextTurn };
    }
    return prev;
  });

  for (const m of evaluation.misconceptions) {
    if (m.type === "NONE") continue;
    const alreadyActive = mergedMisconceptions.some(
      (existing) => existing.type === m.type && !existing.resolvedInTurn,
    );
    if (!alreadyActive && evaluation.assessment !== "correct") {
      mergedMisconceptions.push({
        type: m.type,
        affectedCompetency: m.affectedCompetency,
        description: m.description,
        sourceTurn: decision.nextTurn,
        learnerQuote: m.learnerQuote || learnerMessage.slice(0, 180),
      });
    }
  }

  const verifiedAiSteps: LearnerTraceStep[] = (evaluation.extractedSteps ?? [])
    .filter((s) => s.quote.trim().length > 0)
    .map((s) => ({
      sourceTurn: decision.nextTurn,
      quote: s.quote.slice(0, 260),
      ...(s.iteration != null ? { iteration: s.iteration } : {}),
      ...(s.low != null ? { low: s.low } : {}),
      ...(s.high != null ? { high: s.high } : {}),
      ...(s.mid != null ? { mid: s.mid } : {}),
      ...(s.value != null ? { value: s.value } : {}),
      ...(s.comparison ? { comparison: s.comparison } : {}),
      ...(s.decision ? { decision: s.decision } : {}),
    }));

  const nextTurns = [
    ...state.turns,
    {
      ...(confidence ? { confidence } : {}),
      turnNumber: decision.nextTurn,
      learnerMessage,
      inputType: isExplicitShowSolution ? "valid_solution_request" : evaluation.inputType,
      assessment: evaluation.assessment,
      intervention: decision.intervention,
      tutorMessage,
      providerMode,
      ...(verifiedAiSteps.length > 0 ? { extractedSteps: verifiedAiSteps } : {}),
      createdAt: new Date().toISOString(),
    },
  ];

  const evidenceHistory: CompetencyEvidence[] = [
    ...(state.evidenceHistory ?? state.evidence),
    ...evaluation.evidence,
  ];

  const understandingLabel = decision.isTerminal
    ? deriveUnderstandingLabel(decision.completionReason, decision.nextHintsUsed)
    : null;

  const labelRationale =
    decision.isTerminal && understandingLabel
      ? buildLabelRationale(
          understandingLabel,
          decision.nextTurn,
          decision.nextHintsUsed,
          decision.nextClarificationUsed,
          decision.completionReason,
          state.language,
        )
      : null;

  const isPerfectRun =
    decision.completionReason === "CORRECT_NO_HINT" &&
    mergedMisconceptions.length === 0;

  const nextStepRecommendation = decision.isTerminal
    ? sanitizeSingleNextStep(
        evaluation.nextStep,
        mergedMisconceptions,
        state.language,
        isPerfectRun,
        state.problemId,
      )
    : null;

  return {
    ...state,
    revision: state.revision + 1,
    status: decision.isTerminal ? "COMPLETED" : "ACTIVE",
    learnerTurns: decision.nextTurn,
    hintsUsed: decision.nextHintsUsed,
    clarificationUsed: decision.nextClarificationUsed,
    solutionRevealed: decision.revealSolution,
    completionReason: decision.completionReason,
    understandingLabel,
    nextStepRecommendation,
    labelRationale,
    turns: nextTurns,
    evidence: mergedEvidence,
    evidenceHistory,
    misconceptions: mergedMisconceptions,
    claimedTrace: claims,
    providerMode,
    fallbackNotice,
  };
}

function buildReasoningRepairs(state: RunState): ReasoningRepair[] {
  const repairs: ReasoningRepair[] = [];
  for (const repaired of state.misconceptions) {
    if (repaired.resolvedInTurn === undefined) continue;
    const initialTurnRecord = state.turns.find((t) => t.turnNumber === repaired.sourceTurn);
    const correctedTurnRecord = state.turns.find((t) => t.turnNumber === repaired.resolvedInTurn);
    if (!initialTurnRecord || !correctedTurnRecord) continue;

    const correctedEv = state.evidence.find(
      (e) => e.competencyId === repaired.affectedCompetency && e.status === "demonstrated",
    );

    repairs.push({
      initialMisconception: repaired.description,
      initialQuote: (repaired.learnerQuote || initialTurnRecord.learnerMessage).slice(0, 180),
      initialTurn: repaired.sourceTurn,
      correctedReasoning:
        correctedEv?.summary ||
        "Replaced the misconception with accurate Binary Search midpoint and boundary reasoning.",
      correctedQuote: (correctedEv?.learnerQuote || correctedTurnRecord.learnerMessage).slice(0, 200),
      correctedTurn: repaired.resolvedInTurn,
    });
  }
  return repairs;
}

export function buildUnderstandingReceipt(state: RunState): UnderstandingReceiptData | null {
  if (state.status !== "COMPLETED" || !state.understandingLabel) {
    return null;
  }

  const demonstrated = state.evidence.filter((e) => e.status === "demonstrated");
  const repairs = buildReasoningRepairs(state);
  const learnerSteps: LearnerTraceStep[] = state.turns.flatMap((t) =>
    t.extractedSteps && t.extractedSteps.length > 0
      ? t.extractedSteps
      : readLearnerSteps(t.learnerMessage, t.turnNumber),
  );
  const unresolved = state.misconceptions.filter((m) => !m.resolvedInTurn);
  const remainingGap =
    unresolved.length > 0
      ? unresolved[0].description
      : state.understandingLabel === "Getting Started"
        ? state.language === "hi"
          ? "पूर्ण Binary Search ट्रेस (मध्य इंडेक्स गणना और सीमा अपडेट) का स्वतंत्र अभ्यास अभी शेष है।"
          : "Full independent trace of midpoint calculations and low/high boundary updates."
        : null;

  return {
    competencyEvidence: state.evidence,
    evidenceHistory: state.evidenceHistory ?? state.evidence,
    repairs,
    learnerSteps,
    understandingLabel: state.understandingLabel,
    labelRationale: state.labelRationale ?? "",
    demonstratedCompetencies: demonstrated,
    identifiedMisconceptions: state.misconceptions,
    reasoningRepair: repairs[0] ?? null,
    remainingGap,
    turnsUsed: state.learnerTurns,
    hintsUsed: state.hintsUsed,
    clarificationUsed: state.clarificationUsed,
    solutionRequired: state.solutionRevealed,
    nextStepRecommendation:
      state.nextStepRecommendation ??
      (state.problemId === "bs-canonical"
        ? CONCEPT_CARD_EXTENSION_NEXT_STEPS[state.language]
        : getProblemPedagogy(state.problemId).nextStep),
  };
}

export function toPublicSnapshot(state: RunState, runToken: string): PublicRunSnapshot {
  const maxHints: 1 | 2 = state.clarificationUsed ? 1 : 2;
  const problemId = state.problemId || "bs-canonical";
  const pedagogy = getProblemPedagogy(problemId);
  const workedSolution = state.solutionRevealed
    ? problemId === "bs-canonical" && state.language === "hi"
      ? {
          ...pedagogy.solution,
          explanation: getCanonicalSolution("hi").explanation,
        }
      : pedagogy.solution
    : null;

  return {
    runId: state.runId,
    problemId,
    revision: state.revision,
    status: state.status,
    language: state.language,
    learnerTurns: state.learnerTurns,
    maxTurns: MAX_LEARNER_TURNS,
    hintsUsed: state.hintsUsed,
    maxHints,
    clarificationUsed: state.clarificationUsed,
    solutionRevealed: state.solutionRevealed,
    providerMode: state.providerMode,
    fallbackNotice: state.fallbackNotice,
    turns: state.turns.map((t) => ({
      ...(t.confidence ? { confidence: t.confidence } : {}),
      turnNumber: t.turnNumber,
      learnerMessage: t.learnerMessage,
      intervention: t.intervention,
      tutorMessage: t.tutorMessage,
      createdAt: t.createdAt,
    })),
    learnerClaimedTrace: state.claimedTrace,
    receipt: state.status === "COMPLETED" ? buildUnderstandingReceipt(state) : null,
    workedSolution,
    runToken,
  };
}
