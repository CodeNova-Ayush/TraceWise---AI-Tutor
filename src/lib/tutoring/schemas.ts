import { z } from "zod";
import { MAX_INPUT_LENGTH } from "@/lib/tutoring/concept-card.public";

export const TutorLanguageSchema = z.enum(["en", "hi"]);

export const CompetencyIdSchema = z.enum([
  "INITIAL_BOUNDARIES",
  "MID_CALCULATION",
  "MID_VALUE",
  "TARGET_COMPARISON",
  "SORTED_ORDER_REASONING",
  "SEARCH_DIRECTION",
  "BOUNDARY_UPDATE",
  "ITERATION_TRACE",
  "TERMINATION",
  "FINAL_INDEX",
  "INSPECTION_COUNT",
]);

export const CompetencyStatusSchema = z.enum([
  "demonstrated",
  "partially_demonstrated",
  "missing",
  "misconceived",
  "contradictory",
]);

export const MisconceptionTypeSchema = z.enum([
  "LINEAR_SEARCH",
  "INITIAL_BOUNDARIES",
  "MID_CALCULATION",
  "MID_VALUE_CONFUSION",
  "WRONG_DIRECTION",
  "SORTED_ORDER",
  "BOUNDARY_UPDATE",
  "OFF_BY_ONE",
  "INDEX_CONFUSION",
  "TERMINATION_ERROR",
  "INSPECTION_COUNT",
  "INCOMPLETE_TRACE",
  "CONTRADICTORY_REASONING",
  "UNSUPPORTED_CLAIM",
  "NONE",
]);

export const InputCategorySchema = z.enum([
  "learning_attempt",
  "help_request",
  "valid_solution_request",
  "empty",
  "off_topic",
  "injection_attempt",
  "ambiguous",
]);

export const AssessmentStatusSchema = z.enum([
  "correct",
  "partial",
  "incorrect",
  "insufficient_evidence",
  "not_assessable",
]);

export const SuggestedActionSchema = z.enum([
  "complete_correct",
  "clarify",
  "hint",
  "redirect",
  "show_solution",
]);

export const AiEvidenceItemSchema = z.object({
  competencyId: CompetencyIdSchema,
  status: CompetencyStatusSchema,
  learnerQuote: z.string().max(400),
  sourceTurn: z.number().int().min(1).max(3),
  summary: z.string().min(1).max(240),
});

export const AiMisconceptionItemSchema = z.object({
  type: MisconceptionTypeSchema,
  affectedCompetency: CompetencyIdSchema,
  description: z.string().min(1).max(300),
  learnerQuote: z.string().max(400).optional(),
});

export const AiExtractedStepSchema = z.object({
  quote: z.string().min(1).max(320),
  iteration: z.number().int().min(1).max(12).nullable().optional(),
  low: z.number().int().min(-1).max(100).nullable().optional(),
  high: z.number().int().min(-1).max(100).nullable().optional(),
  mid: z.number().int().min(-1).max(100).nullable().optional(),
  value: z.number().int().min(-1000).max(10000).nullable().optional(),
  comparison: z.string().max(120).nullable().optional(),
  decision: z.string().max(160).nullable().optional(),
});

export const AiEvaluationSchema = z.object({
  inputType: InputCategorySchema,
  assessment: AssessmentStatusSchema,
  requiresClarification: z.boolean(),
  evidence: z.array(AiEvidenceItemSchema).max(12),
  misconceptions: z.array(AiMisconceptionItemSchema).max(6),
  missingCompetencies: z.array(CompetencyIdSchema).max(11),
  extractedSteps: z.array(AiExtractedStepSchema).max(6).optional(),
  suggestedAction: SuggestedActionSchema,
  tutorMessage: z.string().min(1).max(1800),
  nextStep: z.string().max(320).nullable().optional(),
  labelRationale: z.string().max(320).nullable().optional(),
});

export type AiEvaluationResult = z.infer<typeof AiEvaluationSchema>;

export const TraceRowInputSchema = z.object({
  iteration: z.string().max(12).optional().default(""),
  low: z.string().max(12).optional().default(""),
  high: z.string().max(12).optional().default(""),
  mid: z.string().max(12).optional().default(""),
  value: z.string().max(12).optional().default(""),
  decision: z.string().max(240).optional().default(""),
});

export const SubmitTurnRequestSchema = z.object({
  runId: z.string().uuid(),
  problemId: z.string().min(1).max(64).optional().default("bs-canonical"),
  revision: z.number().int().min(0).max(10),
  runToken: z.string().min(16).max(16000),
  confidence: z.enum(["unsure", "somewhat", "quite"]).optional(),
  action: z.enum(["submit", "show_solution"]),
  message: z.string().max(MAX_INPUT_LENGTH).optional().default(""),
  language: TutorLanguageSchema.optional().default("en"),
});

export const StartRunRequestSchema = z.object({
  language: TutorLanguageSchema.optional().default("en"),
  problemId: z.string().min(1).max(64).optional().default("bs-canonical"),
});
