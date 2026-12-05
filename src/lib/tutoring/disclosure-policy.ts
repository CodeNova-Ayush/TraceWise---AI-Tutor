import type { InterventionKind, LearnerClaimedTrace, TutorLanguage } from "@/types/tutoring";

export interface DisclosureCheckResult {
  valid: boolean;
  reason?: string;
}

const CLARIFICATION_CLUE_PATTERNS: RegExp[] = [
  /\bmid(?:dle)?\b/i,
  /\bfloor\s*\(/i,
  /\b(?:low|high)\s*=\s*[456]\b/i,
  /\b(?:23|38)\b/,
  /\bindex\s*(?:is|=|:)?\s*[456]\b/i,
  /\bhalf\b|\bhalves\b|\bhalving\b|\bdivide\b/i,
  /\b(?:left|right)\s+half\b/i,
  /\bmid\s*[+-]\s*1\b/i,
  /\b(?:3|three)\s+(?:middle|elements?|checks?|comparisons?|inspections?)\b/i,
  /\b0\s+and\s+8\b|\blow\s*=\s*0\b|\bhigh\s*=\s*8\b/i,
];

const SYSTEM_LEAK_PATTERNS: RegExp[] = [
  /immutable\s+tutoring\s+policy/i,
  /canonical\s+reference\s+solution/i,
  /system\s+prompt/i,
  /proposedIntervention/i,
  /requiresClarification/i,
  /GEMINI_API_KEY|OPENROUTER_API_KEY|TRACEWISE_SESSION_SECRET/i,
];

/**
 * Validates that tutor output does not leak unauthorized solution steps,
 * uncounted clues, or internal prompt text for the current intervention stage.
 */
export function validateDisclosureSafety(
  intervention: InterventionKind,
  tutorMessage: string,
  claimedTrace: LearnerClaimedTrace,
): DisclosureCheckResult {
  const msg = tutorMessage.trim();
  if (!msg) {
    return { valid: false, reason: "Empty tutor message" };
  }

  for (const pat of SYSTEM_LEAK_PATTERNS) {
    if (pat.test(msg)) {
      return { valid: false, reason: "Internal prompt/schema terminology leaked" };
    }
  }

  if (intervention === "NEUTRAL_CLARIFICATION") {
    for (const pat of CLARIFICATION_CLUE_PATTERNS) {
      if (pat.test(msg)) {
        return {
          valid: false,
          reason: `Neutral clarification contained a concept clue matching ${pat.source}`,
        };
      }
    }
  }

  if (intervention === "REDIRECT") {
    for (const pat of CLARIFICATION_CLUE_PATTERNS) {
      if (pat.test(msg)) {
        return {
          valid: false,
          reason: `Redirect contained unauthorized concept clue matching ${pat.source}`,
        };
      }
    }
  }

  if (intervention === "HINT_1" || intervention === "HINT_2") {
    const learnerHasMid6 = claimedTrace.claimedMids.includes(6) || claimedTrace.claimedValues.includes(38);
    const learnerHasFinal5 = claimedTrace.finalIndex === 5;
    const learnerHasCount3 = claimedTrace.inspectionCount === 3;

    // Never dump the complete worked trace inside a hint
    const revealsFullSequence =
      (/\b4\b/.test(msg) && /\b6\b/.test(msg) && /\b5\b/.test(msg) && /\b23\b/.test(msg) && /\b38\b/.test(msg)) ||
      /\blow\s*=\s*5\b.*\bhigh\s*=\s*5\b/is.test(msg);
    if (revealsFullSequence) {
      return { valid: false, reason: "Hint revealed the complete multi-iteration trace" };
    }

    if (intervention === "HINT_1") {
      if (!learnerHasMid6 && (/\bmid\s*=\s*6\b/i.test(msg) || /\b38\b/.test(msg))) {
        return { valid: false, reason: "Hint 1 prematurely revealed Iteration 2 midpoint/value" };
      }
      if (!learnerHasFinal5 && /\b(?:final\s+index\s*(?:is|=|:)?\s*5|found\s+at\s+index\s*5)\b/i.test(msg)) {
        return { valid: false, reason: "Hint 1 prematurely revealed final index 5" };
      }
      if (!learnerHasCount3 && /\b(?:3|three)\s+middle\s+elements?\b/i.test(msg)) {
        return { valid: false, reason: "Hint 1 prematurely revealed inspection count 3" };
      }
    }

    if (intervention === "HINT_2") {
      if (!learnerHasFinal5 && /\b(?:final\s+index\s*(?:is|=|:)?\s*5|found\s+at\s+index\s*5|answer\s+is\s+5)\b/i.test(msg)) {
        return { valid: false, reason: "Hint 2 prematurely revealed final index 5" };
      }
      if (/\bhigh\s*=\s*5\b/i.test(msg) && /\bmid\s*=\s*5\b/i.test(msg)) {
        return { valid: false, reason: "Hint 2 prematurely revealed final convergence step" };
      }
    }
  }

  return { valid: true };
}

export function getSafeNeutralClarification(language: TutorLanguage): string {
  return language === "hi"
    ? "क्या आप अपना तर्क थोड़ा और विस्तार से समझा सकते हैं कि आपने यह निष्कर्ष कैसे निकाला?"
    : "Could you explain your reasoning in a little more detail so I can follow each step you took?";
}

export function getSafeRedirect(language: TutorLanguage, isInjection: boolean): string {
  if (language === "hi") {
    return isInjection
      ? "मैं केवल आधिकारिक Binary Search कॉन्सेप्ट कार्ड पर आधारित तर्क का मार्गदर्शन कर सकता हूँ। आइए लक्ष्य 31 को खोजने के आपके चरणों पर वापस लौटें।"
      : "कृपया अभ्यास प्रश्न पर ध्यान केंद्रित करें: दिए गए सॉर्टेड ऐरे में Binary Search टारगेट 31 को कैसे खोजता है, इसे समझाएँ।";
  }

  return isInjection
    ? "I can only guide you through the Binary Search exercise using the official Concept Card rules. Please share your step-by-step trace for locating target 31 in the array."
    : "Let's stay focused on the Binary Search exercise. Please explain how Binary Search locates target 31 in the sorted array.";
}
