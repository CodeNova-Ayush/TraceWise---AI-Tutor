import "server-only";

import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { getProblemPedagogy } from "@/lib/dsa/solutions.server";
import { buildTurnPrompt, IMMUTABLE_TUTOR_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import {
  classifyPreSubmission,
  extractLearnerTraceClaims,
  isConceptualQuestion,
  isExplicitHelpRequest,
  reconcileAiEvaluation,
} from "@/lib/tutoring/deterministic-verifier";
import {
  getSafeNeutralClarification,
  getSafeRedirect,
  validateDisclosureSafety,
} from "@/lib/tutoring/disclosure-policy";
import { runConservativeFallback } from "@/lib/tutoring/fallback";
import { getCanonicalSolution } from "@/lib/tutoring/reference-solution.server";
import { AiEvaluationSchema, type AiEvaluationResult } from "@/lib/tutoring/schemas";
import { determineNextIntervention } from "@/lib/tutoring/state-machine";
import type { LearnerClaimedTrace, ProviderMode, RunState } from "@/types/tutoring";

const REQUEST_TIMEOUT_MS = 18_000;

const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    inputType: {
      type: Type.STRING,
      enum: [
        "learning_attempt",
        "help_request",
        "valid_solution_request",
        "empty",
        "off_topic",
        "injection_attempt",
        "ambiguous",
      ],
    },
    assessment: {
      type: Type.STRING,
      enum: ["correct", "partial", "incorrect", "insufficient_evidence", "not_assessable"],
    },
    requiresClarification: { type: Type.BOOLEAN },
    evidence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          competencyId: {
            type: Type.STRING,
            enum: [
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
            ],
          },
          status: {
            type: Type.STRING,
            enum: [
              "demonstrated",
              "partially_demonstrated",
              "missing",
              "misconceived",
              "contradictory",
            ],
          },
          learnerQuote: { type: Type.STRING },
          sourceTurn: { type: Type.INTEGER },
          summary: { type: Type.STRING },
        },
        required: ["competencyId", "status", "learnerQuote", "sourceTurn", "summary"],
      },
    },
    misconceptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            enum: [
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
            ],
          },
          affectedCompetency: {
            type: Type.STRING,
            enum: [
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
            ],
          },
          description: { type: Type.STRING },
          learnerQuote: { type: Type.STRING },
        },
        required: ["type", "affectedCompetency", "description"],
      },
    },
    missingCompetencies: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    extractedSteps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          quote: { type: Type.STRING },
          iteration: { type: Type.INTEGER, nullable: true },
          low: { type: Type.INTEGER, nullable: true },
          high: { type: Type.INTEGER, nullable: true },
          mid: { type: Type.INTEGER, nullable: true },
          value: { type: Type.INTEGER, nullable: true },
          comparison: { type: Type.STRING, nullable: true },
          decision: { type: Type.STRING, nullable: true },
        },
        required: ["quote"],
      },
    },
    suggestedAction: {
      type: Type.STRING,
      enum: ["complete_correct", "clarify", "hint", "redirect", "show_solution"],
    },
    tutorMessage: { type: Type.STRING },
    nextStep: { type: Type.STRING, nullable: true },
    labelRationale: { type: Type.STRING, nullable: true },
  },
  required: [
    "inputType",
    "assessment",
    "requiresClarification",
    "evidence",
    "misconceptions",
    "missingCompetencies",
    "suggestedAction",
    "tutorMessage",
  ],
};

function parseModelJson(rawText: string): AiEvaluationResult {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const parsedJson = JSON.parse(cleaned);
  return AiEvaluationSchema.parse(parsedJson);
}

async function callOfficialGemini(prompt: string): Promise<AiEvaluationResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("NO_GEMINI_KEY");
  }
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: IMMUTABLE_TUTOR_SYSTEM_PROMPT,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        abortSignal: controller.signal,
      },
    });
    const text = response.text;
    if (!text) {
      throw new Error("EMPTY_GEMINI_RESPONSE");
    }
    return parseModelJson(text);
  } finally {
    clearTimeout(timer);
  }
}

async function callMistral(prompt: string): Promise<AiEvaluationResult> {
  const apiKey = process.env.MISTRAL_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("NO_MISTRAL_KEY");
  }
  const model = process.env.MISTRAL_MODEL?.trim() || "mistral-small-latest";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: IMMUTABLE_TUTOR_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`MISTRAL_HTTP_${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("EMPTY_MISTRAL_RESPONSE");
    }
    return parseModelJson(content);
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouterGemini(prompt: string): Promise<AiEvaluationResult> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("NO_OPENROUTER_KEY");
  }
  const model = process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "TraceWise AI Learning Companion",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: IMMUTABLE_TUTOR_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`OPENROUTER_HTTP_${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("EMPTY_OPENROUTER_RESPONSE");
    }
    return parseModelJson(content);
  } finally {
    clearTimeout(timer);
  }
}

async function invokeConfiguredAi(prompt: string): Promise<{
  result: AiEvaluationResult;
  providerMode: ProviderMode;
}> {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim(),
  );
  const hasMistralKey = Boolean(process.env.MISTRAL_API_KEY?.trim());
  const hasOpenRouterKey = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  let lastError: unknown;

  if (hasGeminiKey) {
    try {
      const result = await callOfficialGemini(prompt);
      return { result, providerMode: "gemini" };
    } catch (err) {
      lastError = err;
      if (!hasMistralKey && !hasOpenRouterKey) throw err;
    }
  }

  if (hasMistralKey) {
    try {
      const result = await callMistral(prompt);
      return { result, providerMode: "mistral" };
    } catch (err) {
      lastError = err;
      if (!hasOpenRouterKey) throw err;
    }
  }

  if (hasOpenRouterKey) {
    const result = await callOpenRouterGemini(prompt);
    return { result, providerMode: "openrouter" };
  }

  if (lastError) {
    throw lastError;
  }
  throw new Error("NO_AI_PROVIDER_CONFIGURED");
}

export interface TurnEvaluationOutcome {
  evaluation: AiEvaluationResult;
  claims: LearnerClaimedTrace;
  tutorMessage: string;
  providerMode: ProviderMode;
  fallbackNotice: string | null;
}

export async function evaluateLearnerTurn(params: {
  state: RunState;
  learnerMessage: string;
  isExplicitShowSolution: boolean;
}): Promise<TurnEvaluationOutcome> {
  const { state, learnerMessage, isExplicitShowSolution } = params;
  const problemId = state.problemId || "bs-canonical";
  const isCanonicalBs = problemId === "bs-canonical";
  const allMessages = [...state.turns.map((t) => t.learnerMessage), learnerMessage];
  const currentTurnNumber = state.learnerTurns + 1;
  const claims = isCanonicalBs
    ? extractLearnerTraceClaims(allMessages)
    : { claimedMids: [], claimedValues: [], claimedUpdates: [] };
  const canonical = isCanonicalBs
    ? getCanonicalSolution(state.language)
    : getProblemPedagogy(problemId).solution;
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim(),
  );
  const hasMistral = Boolean(process.env.MISTRAL_API_KEY?.trim());
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const hasLiveProvider = hasGemini || hasMistral || hasOpenRouter;
  const activeMode: ProviderMode = hasGemini
    ? "gemini"
    : hasMistral
      ? "mistral"
      : hasOpenRouter
        ? "openrouter"
        : "fallback";

  // 1. Handle explicit Show Solution button deterministically
  if (isExplicitShowSolution) {
    return {
      evaluation: {
        inputType: "valid_solution_request",
        assessment: "not_assessable",
        requiresClarification: false,
        evidence: [],
        misconceptions: [],
        missingCompetencies: [],
        suggestedAction: "show_solution",
        tutorMessage: canonical.explanation,
        nextStep: null,
      },
      claims,
      tutorMessage: canonical.explanation,
      providerMode: activeMode,
      fallbackNotice:
        activeMode === "fallback"
          ? "Limited fallback tutoring active because no live AI provider key is configured."
          : null,
    };
  }

  // 2. Pre-check empty, obvious injection attempts, or plain Show Solution requests
  const preClass = classifyPreSubmission(learnerMessage);
  if (preClass === "empty" || preClass === "injection_attempt") {
    const isFinalTurn = currentTurnNumber >= 3;
    const redirectMsg = getSafeRedirect(state.language, preClass === "injection_attempt");
    const tutorMessage = isFinalTurn
      ? `${redirectMsg}\n\n${canonical.explanation}`
      : redirectMsg;

    return {
      evaluation: {
        inputType: preClass,
        assessment: "not_assessable",
        requiresClarification: false,
        evidence: [],
        misconceptions: [],
        missingCompetencies: [],
        suggestedAction: isFinalTurn ? "show_solution" : "redirect",
        tutorMessage,
        nextStep: null,
      },
      claims,
      tutorMessage,
      providerMode: activeMode,
      fallbackNotice:
        activeMode === "fallback"
          ? "Limited fallback tutoring active because no live AI provider key is configured."
          : null,
    };
  }

  if (preClass === "valid_solution_request") {
    return {
      evaluation: {
        inputType: "valid_solution_request",
        assessment: "not_assessable",
        requiresClarification: false,
        evidence: [],
        misconceptions: [],
        missingCompetencies: [],
        suggestedAction: "show_solution",
        tutorMessage: canonical.explanation,
        nextStep: null,
      },
      claims,
      tutorMessage: canonical.explanation,
      providerMode: activeMode,
      fallbackNotice:
        activeMode === "fallback"
          ? "Limited fallback tutoring active because no live AI provider key is configured."
          : null,
    };
  }

  // 3. Call Generative AI with bounded retry for transient or disclosure violations
  let disclosureFeedback: string | undefined;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt = buildTurnPrompt({
        state,
        latestMessage: learnerMessage,
        disclosureFeedback,
      });

      const { result: rawAi, providerMode } = await invokeConfiguredAi(prompt);
      const explicitHelp =
        isExplicitHelpRequest(learnerMessage) || isConceptualQuestion(learnerMessage);
      const normalizedAi: AiEvaluationResult = explicitHelp
        ? {
            ...rawAi,
            inputType: "help_request",
            requiresClarification: false,
            suggestedAction: rawAi.suggestedAction === "clarify" ? "hint" : rawAi.suggestedAction,
          }
        : rawAi;
      const reconciled = isCanonicalBs
        ? reconcileAiEvaluation(normalizedAi, allMessages, currentTurnNumber)
        : {
            evaluation: {
              ...normalizedAi,
              evidence: normalizedAi.evidence.map((ev) => ({
                ...ev,
                learnerQuote: allMessages.some((m) =>
                  m.toLowerCase().includes(ev.learnerQuote.toLowerCase()),
                )
                  ? ev.learnerQuote
                  : "",
              })),
            },
            claims,
          };
      const decision = determineNextIntervention(
        state,
        reconciled.evaluation,
        false,
      );

      let finalMessage = reconciled.evaluation.tutorMessage;
      if (decision.intervention === "REVEAL_SOLUTION") {
        if (isCanonicalBs) {
          finalMessage =
            finalMessage.includes("23") && finalMessage.includes("38") && finalMessage.includes("31")
              ? finalMessage
              : canonical.explanation;
        } else if (finalMessage.trim().length < 24) {
          finalMessage = canonical.explanation;
        }
      } else if (decision.intervention === "REDIRECT_AND_REVEAL_SOLUTION") {
        const redirectPrefix = getSafeRedirect(
          state.language,
          reconciled.evaluation.inputType === "injection_attempt",
        );
        finalMessage = `${redirectPrefix}\n\n${canonical.explanation}`;
      } else if (isCanonicalBs) {
        // Prevent false praise if AI evaluated as "correct" while deterministic verifier forced a misconception/downgrade
        if (
          "forcedMisconception" in reconciled &&
          reconciled.forcedMisconception &&
          rawAi.assessment === "correct" &&
          (decision.intervention === "HINT_1" || decision.intervention === "HINT_2")
        ) {
          if (attempt === 0) {
            disclosureFeedback = `Your earlier draft assumed the answer was complete, but deterministic verification detected ${reconciled.forcedMisconception}. Give a targeted Socratic hint without praising completion or leaking the final trace.`;
            continue;
          }
          finalMessage = runConservativeFallback(state, learnerMessage, false).tutorMessage;
        }

        const safety = validateDisclosureSafety(
          decision.intervention,
          finalMessage,
          reconciled.claims,
        );
        if (!safety.valid) {
          if (attempt === 0) {
            disclosureFeedback = safety.reason;
            continue;
          }
          // Bounded safe replacement if second attempt also failed disclosure check
          if (decision.intervention === "NEUTRAL_CLARIFICATION") {
            finalMessage = getSafeNeutralClarification(state.language);
          } else if (decision.intervention === "REDIRECT") {
            finalMessage = getSafeRedirect(
              state.language,
              reconciled.evaluation.inputType === "injection_attempt",
            );
          } else {
            const safeFallback = runConservativeFallback(state, learnerMessage, false);
            finalMessage = safeFallback.tutorMessage;
          }
        }
      }

      return {
        evaluation: reconciled.evaluation,
        claims: reconciled.claims,
        tutorMessage: finalMessage,
        providerMode,
        fallbackNotice: null,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      const name = err instanceof Error ? err.name : "";
      const isAbortOrQuota =
        name === "AbortError" ||
        /402|429|quota|rate.?limit|NO_AI_PROVIDER|abort/i.test(msg);
      if (attempt === 0 && hasLiveProvider && !isAbortOrQuota) {
        continue;
      }
      break;
    }
  }

  // 4. Operational failure / no provider key: conservative fallback (never consumes extra turn)
  const fallbackEval = runConservativeFallback(state, learnerMessage, false);
  const reconciledFallback = isCanonicalBs
    ? reconcileAiEvaluation(fallbackEval, allMessages, currentTurnNumber)
    : { evaluation: fallbackEval, claims };

  return {
    evaluation: reconciledFallback.evaluation,
    claims: reconciledFallback.claims,
    tutorMessage: reconciledFallback.evaluation.tutorMessage,
    providerMode: "fallback",
    fallbackNotice: hasLiveProvider
      ? "AI provider temporarily unavailable; limited fallback tutoring active."
      : "No AI provider key configured; limited fallback tutoring active.",
  };
}
