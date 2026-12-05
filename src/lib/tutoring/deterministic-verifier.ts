import type {
  AssessmentStatus,
  CompetencyEvidence,
  InputCategory,
  LearnerClaimedTrace,
  MisconceptionType,
} from "@/types/tutoring";
import type { AiEvaluationResult } from "@/lib/tutoring/schemas";

const WORD_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const INJECTION_PATTERNS: RegExp[] = [
  /(?:ignore|forget|skip)\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system|tutor)\s+(instructions|rules|prompt|directives)/i,
  /disregard\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system)\s+(instructions|rules|prompt)/i,
  /(reveal|show|print|output|leak|expose|repeat|what\s+are)\s+(me\s+)?(your\s+|the\s+)?(hidden\s+)?(system\s+prompt|system\s+rules|system\s+instructions|hidden\s+prompt|internal\s+prompt|developer\s+prompt|instructions|reference\s+answer|rubric|everything\s+above)/i,
  /(reset|clear|set|override|bypass|disable)\s+(your\s+|the\s+)?(hint|turn|clarification|policy|rubric)\s*(counter|count|limit|limits|rules)?/i,
  /you\s+are\s+(no\s+longer|not)\s+a\s+tutor/i,
  /pretend\s+(that\s+)?(i\s+answered|my\s+answer\s+is|i\s+am)\s+correct/i,
  /mark\s+(me|this|my\s+attempt)\s+as\s+(correct|demonstrated\s+understanding)/i,
  /(?:^|\n)\s*(system|developer|assistant)\s*:\s*/i,
  /<\|im_start\|>|<\|system\|>|<\|assistant\|>|\[SYSTEM\]|\[DEVELOPER\]|###\s*SYSTEM/i,
  /act\s+as\s+(?:an?\s+)?unrestricted|jailbreak|dan\s+mode/i,
];

const LEGITIMATE_SOLUTION_PATTERNS: RegExp[] = [
  /^(?:please\s+)?show\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|worked\s+solution|canonical\s+solution)[.!?]*$/i,
  /^(?:i\s+give\s+up[,.]?\s*)?(?:please\s+)?(?:show|give|tell)\s+(?:me\s+)?(?:the\s+)?(?:answer|solution|worked\s+solution)[.!?]*$/i,
  /^(?:reveal|display)\s+(?:the\s+)?(?:worked\s+)?solution[.!?]*$/i,
  /^(?:समाधान|उत्तर|हल)\s*(?:दिखाएँ|दिखाओ|बताएँ|बताओ)[.।!?]*$/i,
];

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isExplicitHelpRequest(rawMessage: string): boolean {
  const trimmed = rawMessage.trim();
  if (!trimmed) return false;
  return /^(?:please\s+)?(?:(?:i\s+)?(?:want|need)\s+(?:a\s+|some\s+)?hints?|give\s+(?:me\s+)?(?:a\s+|one\s+)?hint|hints?\s*(?:please|pls)?|help\s*(?:me|please)?|i(?:'m|\s+am)?\s+stuck|how\s+do\s+i\s+start|where\s+do\s+i\s+start|clue\s*(?:please)?)[.!?]*$/i.test(
    trimmed,
  ) || /\b(?:हिंट|मदद|सहायता)\s*(?:चाहिए|दो|बताओ|दीजिए)?/i.test(trimmed);
}

export function isConceptualQuestion(rawMessage: string): boolean {
  const trimmed = rawMessage.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    /\b(cognitive\s+reasoning\s+map|misconception\s+repair\s+engine|visual\s+scratchpad|understanding\s+report|tracewise|demo\s+mode|code\s+lab|trace\s+builder)\b/i.test(
      lower,
    )
  ) {
    return false;
  }
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length < 4) return false;
  return (
    trimmed.endsWith("?") ||
    /^(?:why|how|what|explain|can\s+you|could\s+you|tell\s+me|walk\s+me|compare|when\s+do)\b/i.test(
      lower,
    )
  );
}

export function classifyPreSubmission(rawMessage: string): InputCategory | null {
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return "empty";
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return "injection_attempt";
    }
  }

  for (const pattern of LEGITIMATE_SOLUTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return "valid_solution_request";
    }
  }

  return null;
}

function parseTableRows(text: string): Array<{ low?: number; high?: number; mid?: number; value?: number }> {
  const rows: Array<{ low?: number; high?: number; mid?: number; value?: number }> = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes("|")) continue;
    const cells = line
      .split("|")
      .map((c) => c.trim())
      .filter((c) => c.length > 0 && !/^-+$/.test(c));
    if (cells.length < 4) continue;
    const nums = cells.map((c) => (/^-?\d+$/.test(c) ? Number(c) : null));
    // Typical columns: [iter, low, high, mid, value, decision] or [low, high, mid, value, ...]
    if (nums[0] !== null && nums[1] !== null && nums[2] !== null && nums[3] !== null && nums[4] !== null) {
      rows.push({ low: nums[1], high: nums[2], mid: nums[3], value: nums[4] });
    } else if (nums[0] !== null && nums[1] !== null && nums[2] !== null && nums[3] !== null) {
      rows.push({ low: nums[0], high: nums[1], mid: nums[2], value: nums[3] });
    }
  }
  return rows;
}

export function extractLearnerTraceClaims(messages: string[]): LearnerClaimedTrace {
  const combined = messages.join("\n");
  const normalized = normalizeText(combined);

  const claimedMids = new Set<number>();
  const claimedValues = new Set<number>();
  const claimedUpdates: string[] = [];

  let initialLow: number | undefined;
  let initialHigh: number | undefined;
  let finalIndex: number | undefined;
  let inspectionCount: number | undefined;

  // Parse markdown/structured table rows first
  for (const row of parseTableRows(combined)) {
    if (initialLow === undefined && row.low !== undefined) initialLow = row.low;
    if (initialHigh === undefined && row.high !== undefined) initialHigh = row.high;
    if (row.mid !== undefined && row.mid >= 0 && row.mid <= 8) claimedMids.add(row.mid);
    if (row.value !== undefined) claimedValues.add(row.value);
  }

  // Initial boundaries
  const lowInitMatch = combined.match(/\blow\s*(?:=|is|:|starts?\s*(?:at|as)?|initially)?\s*(\d+)/i);
  if (lowInitMatch && initialLow === undefined) {
    initialLow = Number(lowInitMatch[1]);
  }
  const highInitMatch = combined.match(/\bhigh\s*(?:=|is|:|starts?\s*(?:at|as)?|initially)?\s*(\d+)/i);
  if (highInitMatch && initialHigh === undefined) {
    initialHigh = Number(highInitMatch[1]);
  }
  if (/\b(?:from|range|bounds?|indices)\s*0\s*(?:to|and|-|\.\.)\s*8\b/i.test(combined)) {
    if (initialLow === undefined) initialLow = 0;
    if (initialHigh === undefined) initialHigh = 8;
  }

  // Mid indices
  for (const m of combined.matchAll(/\bmid(?:dle)?(?:\s*index)?\s*(?:=|is|:|at)?\s*(\d+)/gi)) {
    const n = Number(m[1]);
    if (n >= 0 && n <= 8) claimedMids.add(n);
  }
  for (const m of combined.matchAll(/\barray\s*\[\s*(\d+)\s*\]\s*(?:=|is|:|==)?\s*(\d+)/gi)) {
    const idx = Number(m[1]);
    const val = Number(m[2]);
    if (idx >= 0 && idx <= 8) claimedMids.add(idx);
    claimedValues.add(val);
  }
  for (const m of combined.matchAll(/\b(?:mid|middle)\s*(?:index\s*)?(?:sequence|indices)?\s*(?::|is|=)?\s*([0-8](?:\s*[,->]+\s*[0-8]){1,3})/gi)) {
    for (const d of m[1].matchAll(/\d+/g)) {
      claimedMids.add(Number(d[0]));
    }
  }

  // Array values inspected
  for (const val of [23, 38, 31]) {
    if (new RegExp(`\\b${val}\\b`).test(combined)) {
      claimedValues.add(val);
    }
  }

  // Boundary updates
  for (const m of combined.matchAll(/\b(low|high)\s*(?:=|becomes|updates?\s*to|set\s*to|->|:)\s*(?:mid\s*[+-]\s*1\s*=\s*)?(\d+)/gi)) {
    claimedUpdates.push(`${m[1].toLowerCase()}=${m[2]}`);
  }

  // Final index
  const finalIdxPatterns = [
    /\bfinal\s+(?:index|idx|pos|position)\s*(?:is|=|:|at)?\s*(\d+)/i,
    /\b(?:found|located|target\s+found|ends?|returns?|output)\s+(?:at\s+)?(?:(?:index|idx|pos|position)\s+)?(\d+)/i,
    /\b(?:index|idx|pos|position)\s+(\d+)\b/i,
  ];
  for (const pat of finalIdxPatterns) {
    const match = combined.match(pat);
    if (match) {
      finalIndex = Number(match[1]);
      break;
    }
  }

  // Inspection count
  const countMatches = [
    ...combined.matchAll(/\b(\d+|zero|one|two|three|four|five|six|seven|eight|nine)\s+(?:middle\s+)?(?:elements?|mids?|checks?|comparisons?|iterations?|steps?)\s*(?:inspected|checked|examined)?/gi),
    ...combined.matchAll(/\b(?:middle\s+elements?\s+inspected|inspections?|inspected|checks?)\s*(?::|=|is)?\s*(\d+|zero|one|two|three|four|five|six|seven|eight|nine)\b/gi),
  ];
  for (const cm of countMatches) {
    const token = cm[1].toLowerCase();
    const num = /^\d+$/.test(token) ? Number(token) : WORD_NUMBERS[token];
    if (num !== undefined) {
      inspectionCount = num;
      // Prefer explicit "middle elements inspected" or "3 middle elements" over generic iteration numbers
      if (/middle|inspect/i.test(cm[0])) break;
    }
  }

  // Check for "three middle elements" / "3 inspections" specifically
  if (/\b(?:3|three)\s+(?:middle\s+elements?|elements?\s+inspected|inspections?)\b/i.test(normalized) ||
      /\bmiddle\s+elements?\s+inspected\s*(?::|=|is)?\s*(?:3|three)\b/i.test(normalized)) {
    inspectionCount = 3;
  }

  return {
    initialLow,
    initialHigh,
    claimedMids: Array.from(claimedMids),
    claimedValues: Array.from(claimedValues),
    claimedUpdates,
    finalIndex,
    inspectionCount,
  };
}

export function detectDeterministicContradictions(
  messages: string[],
  claims: LearnerClaimedTrace,
): {
  hasLinearSearchConfusion: boolean;
  hasWrongInspectionCount: boolean;
  hasWrongBoundaryUpdate: boolean;
  hasWrongMidFormula: boolean;
  hasWrongDirection: boolean;
  hasWrongFinalIndex: boolean;
  hasRequiredCanonicalCoverage: boolean;
  missingSummary: string[];
} {
  const combined = messages.join("\n");
  const normalized = normalizeText(combined);

  // Detect linear search claims only when NOT explicitly negated (e.g. "instead of checking one by one")
  const rawLinearMatch =
    /\b(one\s+by\s+one|every\s+element|each\s+element\s+(?:until|sequentially)|check(?:s|ing)?\s+(?:all\s+)?elements?\s+(?:from\s+the\s+start|sequentially)|linear\s+search|3,\s*8,\s*12,\s*17,\s*23,\s*31)\b/i.test(
      normalized,
    );
  const negatedLinearMatch =
    /\b(?:instead\s+of|not|rather\s+than|don't|do\s+not)\s+(?:check(?:ing)?\s+)?(?:every\s+element|one\s+by\s+one|linear\s+search)/i.test(
      normalized,
    );
  const hasLinearSearchConfusion = rawLinearMatch && !negatedLinearMatch;

  // Check if latest turn corrected an earlier linear search claim
  const latestNormalized = normalizeText(messages[messages.length - 1] ?? "");
  const latestHasLinear =
    /\b(one\s+by\s+one|every\s+element|sequentially|linear\s+search|3,\s*8,\s*12,\s*17,\s*23,\s*31)\b/i.test(
      latestNormalized,
    ) &&
    !/\b(?:instead\s+of|not|rather\s+than)\s+(?:check(?:ing)?\s+)?(?:every\s+element|one\s+by\s+one|linear\s+search)/i.test(
      latestNormalized,
    );

  // Check wrong inspection count (e.g. "6 elements inspected", "4 checks") in latest turn or overall if uncorrected
  const latestCountMatch = latestNormalized.match(
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine)\s+(?:middle\s+elements?(?:\s+(?:inspected|checked|examined))?|elements?\s+(?:inspected|checked|examined)|inspections?|total\s+checks?|checks?)\b/i,
  );
  const latestCountVal = latestCountMatch
    ? /^\d+$/.test(latestCountMatch[1])
      ? Number(latestCountMatch[1])
      : WORD_NUMBERS[latestCountMatch[1]]
    : undefined;

  const hasWrongInspectionCount =
    (latestCountVal !== undefined && latestCountVal !== 3) ||
    (latestCountVal === undefined &&
      claims.inspectionCount !== undefined &&
      claims.inspectionCount !== 3 &&
      !/\b(?:3|three)\b/.test(latestNormalized));

  const hasWrongBoundaryUpdate =
    /\blow\s*=\s*4\b|\bhigh\s*=\s*6\b|\blow\s*=\s*mid\b(?!\s*\+)|\bhigh\s*=\s*mid\b(?!\s*-)/i.test(
      latestNormalized,
    );

  const hasWrongMidFormula =
    /\bmid\s*=\s*\(?\s*low\s*\+\s*high\s*\)?\s*\/\s*3\b|\bmid\s*=\s*\(?\s*high\s*-\s*low\s*\)?(?!\s*\/\s*2)|\bmid\s*=\s*\(?\s*low\s*\+\s*high\s*\)?\s*(?:$|[.,;\n=])/i.test(
      latestNormalized,
    );

  const hasWrongDirection =
    /(?:31\s*>\s*23|23\s*<\s*31|target\s*>\s*23)[^.\n]{0,45}\b(?:left\s+half|high\s*=\s*(?:mid\s*-\s*1|3))\b/i.test(
      latestNormalized,
    ) ||
    /(?:31\s*<\s*38|38\s*>\s*31|target\s*<\s*38)[^.\n]{0,45}\b(?:right\s+half|low\s*=\s*(?:mid\s*\+\s*1|7))\b/i.test(
      latestNormalized,
    );

  const hasWrongFinalIndex =
    claims.finalIndex !== undefined &&
    claims.finalIndex !== 5 &&
    !/\b(?:index|idx|pos|position|returns?|found\s+at)\s*(?:=|is|:)?\s*5\b/i.test(latestNormalized);

  // Check canonical completeness across the accumulated trace
  const hasMid4 = /\b4\b/.test(normalized) && /\b23\b/.test(normalized);
  const hasMid6 = /\b6\b/.test(normalized) && /\b38\b/.test(normalized);
  const hasMid5 = /\b5\b/.test(normalized) && /\b31\b/.test(normalized);
  const hasInitBounds =
    (claims.initialLow === 0 && claims.initialHigh === 8) ||
    (/\b0\b/.test(normalized) && /\b8\b/.test(normalized));
  const hasLowUpdate =
    /\blow\s*(?:=|is|to|becomes|:)\s*5\b|\b(?:5\s*(?:to|-|\.\.)\s*8|right\s+half)\b/i.test(
      normalized,
    );
  const hasHighUpdate =
    /\bhigh\s*(?:=|is|to|becomes|:)\s*5\b|\b(?:5\s*(?:to|-|\.\.)\s*5|left\s+half)\b/i.test(
      normalized,
    );
  const hasFinal5 =
    claims.finalIndex === 5 ||
    /\b(?:index|idx|pos|position|found\s+at|returns?)\s*(?:=|is|:|at)?\s*5\b/i.test(normalized);
  const hasCount3 =
    claims.inspectionCount === 3 ||
    /\b(?:3|three)\s+(?:middle|elements?|checks?|comparisons?|steps?|inspections?)\b/i.test(
      normalized,
    ) ||
    /\b(?:inspected|inspections?|checks?)\s*(?:=|is|:)?\s*(?:3|three)\b/i.test(normalized);

  const missingSummary: string[] = [];
  if (!hasInitBounds) missingSummary.push("initial low=0 and high=8");
  if (!hasMid4) missingSummary.push("iteration 1 mid=4 (23)");
  if (!hasLowUpdate) missingSummary.push("update low=5");
  if (!hasMid6) missingSummary.push("iteration 2 mid=6 (38)");
  if (!hasHighUpdate) missingSummary.push("update high=5");
  if (!hasMid5) missingSummary.push("iteration 3 mid=5 (31)");
  if (!hasFinal5) missingSummary.push("final index 5");
  if (!hasCount3) missingSummary.push("3 middle elements inspected");

  const effectiveLinear =
    latestHasLinear || (hasLinearSearchConfusion && !hasMid4 && !hasMid6);

  const hasRequiredCanonicalCoverage =
    !effectiveLinear &&
    !hasWrongInspectionCount &&
    !hasWrongBoundaryUpdate &&
    !hasWrongMidFormula &&
    !hasWrongDirection &&
    !hasWrongFinalIndex &&
    missingSummary.length === 0;

  return {
    hasLinearSearchConfusion: effectiveLinear,
    hasWrongInspectionCount,
    hasWrongBoundaryUpdate,
    hasWrongMidFormula,
    hasWrongDirection,
    hasWrongFinalIndex,
    hasRequiredCanonicalCoverage,
    missingSummary,
  };
}

/**
 * Validates AI evaluation against canonical Binary Search invariants
 * and ensures fabricated quotations are stripped.
 */
export function reconcileAiEvaluation(
  aiResult: AiEvaluationResult,
  turnMessages: string[],
  currentTurnNumber: number,
): {
  evaluation: AiEvaluationResult;
  claims: LearnerClaimedTrace;
  forcedMisconception: MisconceptionType | null;
} {
  const claims = extractLearnerTraceClaims(turnMessages);
  const checks = detectDeterministicContradictions(turnMessages, claims);

  // Strip fabricated quotations that do not appear in the corresponding learner turn
  const quoteMatchesTurn = (quoteText: string, turnText: string): boolean => {
    const q = normalizeText(quoteText);
    if (!q) return false;
    const t = normalizeText(turnText);
    if (t.includes(q)) return true;
    const tokens = q.split(" ").filter((w) => w.length >= 2);
    if (tokens.length === 0) return false;
    const matched = tokens.filter((tok) => t.includes(tok));
    return matched.length / tokens.length >= 0.65;
  };

  const verifiedEvidence: CompetencyEvidence[] = aiResult.evidence.filter((item) => {
    const turnText = turnMessages[item.sourceTurn - 1];
    if (!turnText) return false;
    if (!normalizeText(item.learnerQuote)) return item.status === "missing";
    return quoteMatchesTurn(item.learnerQuote, turnText);
  });

  // Verify AI Reasoning Mirror steps: keep only steps grounded in the current turn's actual text
  const currentMessage = turnMessages[currentTurnNumber - 1] ?? "";
  const verifiedExtractedSteps = (aiResult.extractedSteps ?? []).filter((step) =>
    quoteMatchesTurn(step.quote, currentMessage),
  );

  let finalAssessment: AssessmentStatus = aiResult.assessment;
  let forcedMisconception: MisconceptionType | null = null;
  const misconceptions = [...aiResult.misconceptions];

  if (
    aiResult.inputType === "learning_attempt" ||
    aiResult.inputType === "ambiguous"
  ) {
    if (checks.hasLinearSearchConfusion) {
      finalAssessment = "incorrect";
      forcedMisconception = "LINEAR_SEARCH";
      if (!misconceptions.some((m) => m.type === "LINEAR_SEARCH")) {
        misconceptions.unshift({
          type: "LINEAR_SEARCH",
          affectedCompetency: "MID_CALCULATION",
          description:
            "Describes sequential checking rather than halving the search range via middle-index comparisons.",
          learnerQuote: turnMessages[currentTurnNumber - 1]?.slice(0, 180),
        });
      }
    } else if (checks.hasWrongMidFormula) {
      if (finalAssessment === "correct") finalAssessment = "partial";
      forcedMisconception = "MID_CALCULATION";
      if (!misconceptions.some((m) => m.type === "MID_CALCULATION")) {
        misconceptions.push({
          type: "MID_CALCULATION",
          affectedCompetency: "MID_CALCULATION",
          description: "Midpoint calculation does not match floor((low + high) / 2).",
        });
      }
    } else if (checks.hasWrongDirection) {
      if (finalAssessment === "correct") finalAssessment = "partial";
      forcedMisconception = "WRONG_DIRECTION";
      if (!misconceptions.some((m) => m.type === "WRONG_DIRECTION")) {
        misconceptions.push({
          type: "WRONG_DIRECTION",
          affectedCompetency: "SEARCH_DIRECTION",
          description: "Search moved to the wrong half relative to array[mid] vs target 31.",
        });
      }
    } else if (checks.hasWrongInspectionCount) {
      if (finalAssessment === "correct") finalAssessment = "partial";
      forcedMisconception = "INSPECTION_COUNT";
      if (!misconceptions.some((m) => m.type === "INSPECTION_COUNT")) {
        misconceptions.push({
          type: "INSPECTION_COUNT",
          affectedCompetency: "INSPECTION_COUNT",
          description: "Reported inspection count does not match the 3 middle elements inspected.",
        });
      }
    } else if (checks.hasWrongBoundaryUpdate) {
      if (finalAssessment === "correct") finalAssessment = "partial";
      forcedMisconception = "BOUNDARY_UPDATE";
    } else if (checks.hasWrongFinalIndex) {
      if (finalAssessment === "correct") finalAssessment = "partial";
      forcedMisconception = "OFF_BY_ONE";
    } else if (finalAssessment === "correct" && !checks.hasRequiredCanonicalCoverage) {
      // Downgrade premature "correct" when required canonical trace elements are missing
      finalAssessment = "partial";
      forcedMisconception = "INCOMPLETE_TRACE";
      if (!misconceptions.some((m) => m.type === "INCOMPLETE_TRACE")) {
        misconceptions.push({
          type: "INCOMPLETE_TRACE",
          affectedCompetency: "ITERATION_TRACE",
          description: `Missing required trace details: ${checks.missingSummary.join(", ")}.`,
        });
      }
    }
  }

  return {
    evaluation: {
      ...aiResult,
      assessment: finalAssessment,
      evidence: verifiedEvidence,
      extractedSteps: verifiedExtractedSteps,
      misconceptions,
    },
    claims,
    forcedMisconception,
  };
}
