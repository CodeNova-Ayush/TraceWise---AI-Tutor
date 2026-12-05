import "server-only";

import type { CanonicalSolutionPayload, TraceStep, TutorLanguage } from "@/types/tutoring";

/**
 * Authoritative canonical Binary Search solution.
 * Strictly server-only — never import this module from Client Components.
 */
export const CANONICAL_STEPS_EN: TraceStep[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    value: 23,
    decision: "31 > 23, so discard the left half and set low = mid + 1 = 5.",
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    value: 38,
    decision: "31 < 38, so discard the right half and set high = mid - 1 = 5.",
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    value: 31,
    decision: "array[5] == 31 — target found at index 5.",
  },
];

export const CANONICAL_STEPS_HI: TraceStep[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    value: 23,
    decision: "31 > 23, इसलिए बायाँ हिस्सा छोड़ें और low = mid + 1 = 5 सेट करें।",
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    value: 38,
    decision: "31 < 38, इसलिए दायाँ हिस्सा छोड़ें और high = mid - 1 = 5 सेट करें।",
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    value: 31,
    decision: "array[5] == 31 — टारगेट इंडेक्स 5 पर मिल गया।",
  },
];

export const CANONICAL_FINAL_INDEX = 5;
export const CANONICAL_INSPECTIONS = 3;
export const CANONICAL_MID_SEQUENCE = [4, 6, 5] as const;

export function getCanonicalSolution(language: TutorLanguage): CanonicalSolutionPayload {
  if (language === "hi") {
    return {
      steps: CANONICAL_STEPS_HI,
      finalIndex: CANONICAL_FINAL_INDEX,
      inspections: CANONICAL_INSPECTIONS,
      midSequence: [...CANONICAL_MID_SEQUENCE],
      explanation:
        "Binary Search की शुरुआत low = 0 और high = 8 से होती है। चरण 1 में mid = floor((0 + 8) / 2) = 4 और array[4] = 23 है; चूँकि 31 > 23 है, इसलिए low = 5 हो जाता है। चरण 2 में mid = floor((5 + 8) / 2) = 6 और array[6] = 38 है; चूँकि 31 < 38 है, इसलिए high = 5 हो जाता है। चरण 3 में mid = floor((5 + 5) / 2) = 5 और array[5] = 31 टारगेट से मेल खाता है। कुल 3 मध्य एलिमेंट्स (इंडेक्स 4, 6, 5) जाँचे गए और अंतिम इंडेक्स 5 है।",
    };
  }

  return {
    steps: CANONICAL_STEPS_EN,
    finalIndex: CANONICAL_FINAL_INDEX,
    inspections: CANONICAL_INSPECTIONS,
    midSequence: [...CANONICAL_MID_SEQUENCE],
    explanation:
      "Binary Search starts with low = 0 and high = 8. In Iteration 1, mid = floor((0 + 8) / 2) = 4 with array[4] = 23; since 31 > 23, update low = 5. In Iteration 2, mid = floor((5 + 8) / 2) = 6 with array[6] = 38; since 31 < 38, update high = 5. In Iteration 3, mid = floor((5 + 5) / 2) = 5 with array[5] = 31 matching the target. Final index is 5 after inspecting 3 middle elements (mid sequence: 4, 6, 5).",
  };
}

export const CONCEPT_CARD_EXTENSION_NEXT_STEPS: Record<TutorLanguage, string> = {
  en: "Trace Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target like 25 to verify how the loop terminates when low > high.",
  hi: "[3, 8, 12, 17, 23, 31, 38, 42, 56] पर किसी अनुपस्थित टारगेट (जैसे 25) के लिए Binary Search ट्रेस करें और देखें कि low > high होने पर लूप कैसे समाप्त होता है।",
};
