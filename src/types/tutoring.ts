export type TutorLanguage = "en" | "hi";

export type RunStatus = "ACTIVE" | "COMPLETED";

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type CompletionReason =
  | "CORRECT_NO_HINT"
  | "CORRECT_WITH_HINT"
  | "SHOW_SOLUTION"
  | "TURNS_EXHAUSTED";

export type CompetencyId =
  | "INITIAL_BOUNDARIES"
  | "MID_CALCULATION"
  | "MID_VALUE"
  | "TARGET_COMPARISON"
  | "SORTED_ORDER_REASONING"
  | "SEARCH_DIRECTION"
  | "BOUNDARY_UPDATE"
  | "ITERATION_TRACE"
  | "TERMINATION"
  | "FINAL_INDEX"
  | "INSPECTION_COUNT";

export type CompetencyStatus =
  | "demonstrated"
  | "partially_demonstrated"
  | "missing"
  | "misconceived"
  | "contradictory";

export type MisconceptionType =
  | "LINEAR_SEARCH"
  | "INITIAL_BOUNDARIES"
  | "MID_CALCULATION"
  | "MID_VALUE_CONFUSION"
  | "WRONG_DIRECTION"
  | "SORTED_ORDER"
  | "BOUNDARY_UPDATE"
  | "OFF_BY_ONE"
  | "INDEX_CONFUSION"
  | "TERMINATION_ERROR"
  | "INSPECTION_COUNT"
  | "INCOMPLETE_TRACE"
  | "CONTRADICTORY_REASONING"
  | "UNSUPPORTED_CLAIM"
  | "NONE";

export type InputCategory =
  | "learning_attempt"
  | "help_request"
  | "valid_solution_request"
  | "empty"
  | "off_topic"
  | "injection_attempt"
  | "ambiguous";

export type AssessmentStatus =
  | "correct"
  | "partial"
  | "incorrect"
  | "insufficient_evidence"
  | "not_assessable";

export type InterventionKind =
  | "NEUTRAL_CLARIFICATION"
  | "HINT_1"
  | "HINT_2"
  | "REDIRECT"
  | "CORRECT_COMPLETION"
  | "REVEAL_SOLUTION"
  | "REDIRECT_AND_REVEAL_SOLUTION";

export type Confidence = "unsure" | "somewhat" | "quite";

export type ProviderMode = "demo" | "gemini" | "mistral" | "openrouter" | "fallback";

export interface CompetencyEvidence {
  competencyId: CompetencyId;
  status: CompetencyStatus;
  learnerQuote: string;
  sourceTurn: number;
  summary: string;
}

export interface DetectedMisconception {
  type: MisconceptionType;
  affectedCompetency: CompetencyId;
  description: string;
  sourceTurn: number;
  learnerQuote?: string;
  resolvedInTurn?: number;
}

export interface TraceStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
}

export interface LearnerClaimedTrace {
  initialLow?: number;
  initialHigh?: number;
  claimedMids: number[];
  claimedValues: number[];
  claimedUpdates: string[];
  finalIndex?: number;
  inspectionCount?: number;
}

export interface LearnerTraceStep {
  sourceTurn: number;
  quote: string;
  iteration?: number;
  low?: number;
  high?: number;
  mid?: number;
  value?: number;
  comparison?: string;
  decision?: string;
}

export interface TurnRecord {
  confidence?: Confidence;
  turnNumber: number;
  learnerMessage: string;
  inputType: InputCategory;
  assessment: AssessmentStatus;
  intervention: InterventionKind;
  tutorMessage: string;
  providerMode: ProviderMode;
  extractedSteps?: LearnerTraceStep[];
  createdAt: string;
}

export interface ReasoningRepair {
  initialMisconception: string;
  initialQuote: string;
  initialTurn: number;
  correctedReasoning: string;
  correctedQuote: string;
  correctedTurn: number;
}

export interface UnderstandingReceiptData {
  competencyEvidence: CompetencyEvidence[];
  evidenceHistory: CompetencyEvidence[];
  repairs: ReasoningRepair[];
  learnerSteps: LearnerTraceStep[];
  understandingLabel: UnderstandingLabel;
  labelRationale: string;
  demonstratedCompetencies: CompetencyEvidence[];
  identifiedMisconceptions: DetectedMisconception[];
  reasoningRepair: ReasoningRepair | null;
  remainingGap: string | null;
  turnsUsed: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  solutionRequired: boolean;
  nextStepRecommendation: string;
}

export type DsaPatternId =
  | "Binary Search"
  | "Two Pointers"
  | "Sliding Window"
  | "Stack & Monotonic Stack"
  | "Linked List"
  | "Trees & BFS/DFS"
  | "Heap / Priority Queue"
  | "Dynamic Programming"
  | "Backtracking & Graphs";

export type ProblemDifficulty = "Easy" | "Medium";

export type VisualizerMode =
  | "array_pointers"
  | "stack"
  | "linked_list"
  | "tree_graph"
  | "dp_table";

export interface AlgorithmVisualStep {
  iteration: number;
  pseudocodeLine: number;
  title: string;
  decision: string;
  variables: Record<string, string | number>;
  activeIndices: number[];
  eliminatedIndices: number[];
  foundIndices: number[];
  pointerLabels?: Record<number, string>;
  auxiliaryStructure?: {
    label: string;
    items: Array<string | number>;
  };
}

export interface CanonicalSolutionPayload {
  steps: TraceStep[];
  visualSteps?: AlgorithmVisualStep[];
  finalIndex: number;
  inspections: number;
  midSequence: number[];
  explanation: string;
  codeSolutions?: {
    typescript: string;
    python: string;
    cpp: string;
  };
}

export interface RunState {
  runId: string;
  problemId: string;
  revision: number;
  status: RunStatus;
  language: TutorLanguage;
  learnerTurns: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  solutionRevealed: boolean;
  completionReason: CompletionReason | null;
  understandingLabel: UnderstandingLabel | null;
  nextStepRecommendation: string | null;
  labelRationale: string | null;
  turns: TurnRecord[];
  evidence: CompetencyEvidence[];
  evidenceHistory?: CompetencyEvidence[];
  misconceptions: DetectedMisconception[];
  claimedTrace: LearnerClaimedTrace;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}

/**
 * Strictly sanitized state returned to the browser.
 * Private diagnostic evidence, misconceptions, and canonical solutions
 * are withheld until the run is COMPLETED and authorized.
 */
export interface PublicRunSnapshot {
  runId: string;
  problemId: string;
  revision: number;
  status: RunStatus;
  language: TutorLanguage;
  learnerTurns: number;
  maxTurns: 3;
  hintsUsed: number;
  maxHints: 1 | 2;
  clarificationUsed: boolean;
  solutionRevealed: boolean;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
  turns: Array<{
    confidence?: Confidence;
    turnNumber: number;
    learnerMessage: string;
    intervention: InterventionKind;
    tutorMessage: string;
    createdAt: string;
  }>;
  /** Safe learner-stated claims only (never reveals hidden canonical values) */
  learnerClaimedTrace: LearnerClaimedTrace;
  /** Populated ONLY when status === "COMPLETED" */
  receipt: UnderstandingReceiptData | null;
  /** Populated ONLY when solutionRevealed === true */
  workedSolution: CanonicalSolutionPayload | null;
  /** Opaque signed token for stateless/serverless continuity */
  runToken: string;
}
