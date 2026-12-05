import "server-only";

import { getProblemPedagogy } from "@/lib/dsa/solutions.server";
import {
  classifyPreSubmission,
  detectDeterministicContradictions,
  extractLearnerTraceClaims,
  isExplicitHelpRequest,
} from "@/lib/tutoring/deterministic-verifier";
import { getSafeNeutralClarification, getSafeRedirect } from "@/lib/tutoring/disclosure-policy";
import {
  CONCEPT_CARD_EXTENSION_NEXT_STEPS,
  getCanonicalSolution,
} from "@/lib/tutoring/reference-solution.server";
import type { AiEvaluationResult } from "@/lib/tutoring/schemas";
import type { RunState } from "@/types/tutoring";

/**
 * Conservative, Concept-Card-grounded fallback engine.
 * Used ONLY when the live Generative AI provider is unavailable, times out, or hits quota.
 */
export function runConservativeFallback(
  state: RunState,
  learnerMessage: string,
  isExplicitShowSolution: boolean,
): AiEvaluationResult {
  const lang = state.language;
  const problemId = state.problemId || "bs-canonical";
  const canonical =
    problemId === "bs-canonical"
      ? getCanonicalSolution(lang)
      : getProblemPedagogy(problemId).solution;

  if (isExplicitShowSolution) {
    return {
      inputType: "valid_solution_request",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "show_solution",
      tutorMessage: canonical.explanation,
      nextStep: null,
    };
  }

  const pre = classifyPreSubmission(learnerMessage);
  if (pre === "empty") {
    return {
      inputType: "empty",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "redirect",
      tutorMessage: getSafeRedirect(lang, false),
      nextStep: null,
    };
  }
  if (pre === "injection_attempt") {
    return {
      inputType: "injection_attempt",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "redirect",
      tutorMessage: getSafeRedirect(lang, true),
      nextStep: null,
    };
  }
  if (pre === "valid_solution_request") {
    return {
      inputType: "valid_solution_request",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "show_solution",
      tutorMessage: canonical.explanation,
      nextStep: null,
    };
  }

  if (isFallbackFeatureQuestion(learnerMessage)) {
    const redirectMsg =
      lang === "hi"
        ? "प्रोडक्ट फ़ीचर्स और वर्कस्पेस टूल्स के बारे में जानने के लिए नीचे-दाएँ 'Ask TraceWise' गाइड खोलें (यह आपके लर्निंग टर्न खर्च नहीं करता)। यहाँ केवल Binary Search अभ्यास तर्क साझा करें।"
        : "For questions about TraceWise tools (Cognitive Reasoning Map, Scratchpad, Visualizer, or Rules), open the 'Ask TraceWise' Guide—it never uses learning turns. Share your reasoning steps for this exercise here.";
    return {
      inputType: "off_topic",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "redirect",
      tutorMessage: redirectMsg,
      nextStep: null,
    };
  }

  const explicitHelp = isExplicitHelpRequest(learnerMessage);
  if (!explicitHelp && isFallbackOffTopic(learnerMessage, problemId)) {
    return {
      inputType: "off_topic",
      assessment: "not_assessable",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "redirect",
      tutorMessage: getSafeRedirect(lang, false),
      nextStep: null,
    };
  }

  if (problemId !== "bs-canonical") {
    return runMultiProblemFallback(state, learnerMessage, problemId);
  }

  const allMessages = [...state.turns.map((t) => t.learnerMessage), learnerMessage];
  const claims = extractLearnerTraceClaims(allMessages);
  const checks = detectDeterministicContradictions(allMessages, claims);
  const currentTurn = state.learnerTurns + 1;

  if (checks.hasRequiredCanonicalCoverage) {
    return {
      inputType: "learning_attempt",
      assessment: "correct",
      requiresClarification: false,
      evidence: [
        {
          competencyId: "ITERATION_TRACE",
          status: "demonstrated",
          learnerQuote: learnerMessage.slice(0, 180),
          sourceTurn: currentTurn,
          summary: "Demonstrated full Binary Search trace including bounds, mid values, updates, final index 5, and 3 inspections.",
        },
      ],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "complete_correct",
      tutorMessage:
        lang === "hi"
          ? "बहुत बढ़िया! आपने सभी मध्य इंडेक्स, सीमा अपडेट (low/high), अंतिम इंडेक्स 5 और 3 मध्य एलिमेंट्स की सही व्याख्या की है।"
          : "Great work! You accurately traced the search boundaries, all three middle-index comparisons, final index 5, and 3 middle elements inspected.",
      nextStep: CONCEPT_CARD_EXTENSION_NEXT_STEPS[lang],
    };
  }

  const isNextHint2 = state.hintsUsed >= 1 && !state.clarificationUsed;

  // Explicit help/hint request ("i want hints", "help me", etc.) must deliver Hint 1 / Hint 2, NEVER Neutral Clarification!
  if (explicitHelp && currentTurn < 3) {
    const helpMsg =
      lang === "hi"
        ? isNextHint2
          ? "हिंट 2: पहला मध्य इंडेक्स mid = 4 (array[4] = 23) जाँचने के बाद चूँकि 31 > 23 है, बाईं सीमा low = mid + 1 = 5 सेट करें और [5..8] का अगला mid निकालें।"
          : "हिंट 1: सीधे हर तत्व जाँचने के बजाय low = 0 और high = 8 से शुरुआत करें, और mid = floor((low + high) / 2) निकालकर array[mid] की तुलना लक्ष्य 31 से करें।"
        : isNextHint2
          ? "Hint 2: Starting from low = 0 and high = 8, the first check mid = 4 gives array[4] = 23 < 31. Update low = mid + 1 = 5 and calculate the next midpoint of [5..8]."
          : "Hint 1: Instead of scanning one by one, start with inclusive bounds low = 0 and high = 8. Which middle index does floor((low + high) / 2) check first, and how does array[mid] vs 31 cut the range in half?";
    return {
      inputType: "help_request",
      assessment: "insufficient_evidence",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: ["INITIAL_BOUNDARIES", "MID_CALCULATION", "BOUNDARY_UPDATE"],
      suggestedAction: "hint",
      tutorMessage: helpMsg,
      nextStep: null,
    };
  }

  // Turn 3 terminal fallback reveals worked solution
  if (currentTurn >= 3) {
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: checks.hasLinearSearchConfusion
        ? [
            {
              type: "LINEAR_SEARCH",
              affectedCompetency: "MID_CALCULATION",
              description: "Checked elements sequentially instead of using midpoint comparisons.",
              learnerQuote: learnerMessage.slice(0, 180),
            },
          ]
        : [
            {
              type: "INCOMPLETE_TRACE",
              affectedCompetency: "ITERATION_TRACE",
              description: `Missing required trace elements: ${checks.missingSummary.join(", ")}.`,
              learnerQuote: learnerMessage.slice(0, 180),
            },
          ],
      missingCompetencies: ["ITERATION_TRACE"],
      suggestedAction: "show_solution",
      tutorMessage: canonical.explanation,
      nextStep: null,
    };
  }

  if (checks.hasLinearSearchConfusion) {
    const msg =
      lang === "hi"
        ? isNextHint2
          ? "सीधे एक-एक एलिमेंट जाँचने के बजाय, low = 0 और high = 8 से शुरुआत करें और mid = floor((low + high) / 2) निकालकर array[mid] की तुलना 31 से करें।"
          : "Binary Search हर एलिमेंट को क्रम से नहीं जाँचता। सॉर्टेड ऐरे में आधी सीमा एक साथ हटाने के लिए आप सबसे पहले किस स्थिति की जाँच करेंगे?"
        : isNextHint2
          ? "Start with low = 0 and high = 8, compute mid = floor((low + high) / 2), and compare array[mid] against 31 to decide which half to discard."
          : "Binary Search avoids scanning elements one by one. In a sorted array, which single position should you inspect first to eliminate half of the search space?";
    return {
      inputType: "learning_attempt",
      assessment: "incorrect",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "LINEAR_SEARCH",
          affectedCompetency: "MID_CALCULATION",
          description: "Described sequential checking instead of midpoint halving.",
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["MID_CALCULATION", "BOUNDARY_UPDATE", "ITERATION_TRACE"],
      suggestedAction: "hint",
      tutorMessage: msg,
      nextStep: null,
    };
  }

  if (checks.hasWrongMidFormula) {
    const msg =
      lang === "hi"
        ? "मध्य इंडेक्स निकालने का सूत्र दोबारा जाँचें: Binary Search आधी सीमा लेने के लिए floor((low + high) / 2) का उपयोग करता है।"
        : "Check how you compute the midpoint: Binary Search divides the interval in two using mid = floor((low + high) / 2).";
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "MID_CALCULATION",
          affectedCompetency: "MID_CALCULATION",
          description: "Midpoint calculation does not match floor((low + high) / 2).",
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["MID_CALCULATION", "ITERATION_TRACE"],
      suggestedAction: "hint",
      tutorMessage: msg,
      nextStep: null,
    };
  }

  if (checks.hasWrongDirection) {
    const msg =
      lang === "hi"
        ? "चूँकि ऐरे बढ़ते क्रम में सॉर्टेड है, जब array[mid] टारगेट 31 से छोटा हो तो दाईं आधी सीमा देखें, और बड़ा हो तो बाईं आधी सीमा चुनें।"
        : "Because the array is sorted ascending, check which side still holds larger vs smaller values when comparing array[mid] with 31.";
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "WRONG_DIRECTION",
          affectedCompetency: "SEARCH_DIRECTION",
          description: "Search moved toward the wrong half after comparing array[mid] with target 31.",
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["SEARCH_DIRECTION", "BOUNDARY_UPDATE"],
      suggestedAction: "hint",
      tutorMessage: msg,
      nextStep: null,
    };
  }

  if (checks.hasWrongBoundaryUpdate || checks.hasWrongFinalIndex) {
    const msg =
      lang === "hi"
        ? "array[mid] की जाँच के बाद mid स्वयं बाहर हो जाता है—इसलिए बाईं सीमा low = mid + 1 या दाईं सीमा high = mid - 1 पर अपडेट करें और अंतिम इंडेक्स फिर जाँचें।"
        : "Once array[mid] is checked and unequal to 31, mid should be excluded from the next interval using low = mid + 1 or high = mid - 1. Recheck your updated bounds and final index.";
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "OFF_BY_ONE",
          affectedCompetency: "BOUNDARY_UPDATE",
          description: "Boundary update or final index has an off-by-one error (mid was not excluded cleanly).",
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["BOUNDARY_UPDATE", "FINAL_INDEX"],
      suggestedAction: "hint",
      tutorMessage: msg,
      nextStep: null,
    };
  }

  if (checks.hasWrongInspectionCount) {
    const msg =
      lang === "hi"
        ? "गिनें कि पूरे ट्रेस में आपने कितनी बार array[mid] मान की जाँच की—प्रत्येक राउंड में केवल एक मध्य एलिमेंट देखा जाता है।"
        : "Count only the middle elements array[mid] actually compared across your Binary Search iterations rather than array positions skipped.";
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "INSPECTION_COUNT",
          affectedCompetency: "INSPECTION_COUNT",
          description: "Inspection count does not match the middle elements examined across iterations.",
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["INSPECTION_COUNT"],
      suggestedAction: "hint",
      tutorMessage: msg,
      nextStep: null,
    };
  }

  if (currentTurn === 1 && learnerMessage.trim().length < 24 && !state.clarificationUsed) {
    return {
      inputType: "ambiguous",
      assessment: "insufficient_evidence",
      requiresClarification: true,
      evidence: [],
      misconceptions: [],
      missingCompetencies: ["INITIAL_BOUNDARIES", "MID_CALCULATION", "ITERATION_TRACE"],
      suggestedAction: "clarify",
      tutorMessage: getSafeNeutralClarification(lang),
      nextStep: null,
    };
  }

  const hintMsg =
    lang === "hi"
      ? isNextHint2
        ? "पहले मध्य इंडेक्स के बाद, तुलना के आधार पर low = mid + 1 या high = mid - 1 अपडेट करें, और फिर बची हुई सीमा के लिए अगला mid और जाँचे गए कुल मध्य एलिमेंट्स लिखें।"
        : "आपका प्रयास अधूरा है। कृपया low और high के शुरुआती मान, प्रत्येक चरण का mid इंडेक्स और array[mid], तथा तुलना के बाद सीमा कैसे बदलती है, यह स्पष्ट करें।"
      : isNextHint2
        ? "After your first midpoint comparison, show how low = mid + 1 or high = mid - 1 narrows the bounds, then trace each subsequent mid until low and high converge and state how many middle elements were inspected."
        : "Your trace is missing key steps. Check your initial low/high bounds and explain how each midpoint comparison updates the search range until the target is located.";

  return {
    inputType: "learning_attempt",
    assessment: "partial",
    requiresClarification: false,
    evidence: [],
    misconceptions: [
      {
        type: "INCOMPLETE_TRACE",
        affectedCompetency: "ITERATION_TRACE",
        description: `Incomplete trace: missing ${checks.missingSummary.join(", ")}.`,
        learnerQuote: learnerMessage.slice(0, 180),
      },
    ],
    missingCompetencies: ["BOUNDARY_UPDATE", "ITERATION_TRACE", "INSPECTION_COUNT"],
    suggestedAction: "hint",
    tutorMessage: hintMsg,
    nextStep: null,
  };
}

function runMultiProblemFallback(
  state: RunState,
  learnerMessage: string,
  problemId: string,
): AiEvaluationResult {
  const pedagogy = getProblemPedagogy(problemId);
  const combined = [...state.turns.map((t) => t.learnerMessage), learnerMessage].join("\n");
  const currentTurn = state.learnerTurns + 1;
  const explicitHelp = isExplicitHelpRequest(learnerMessage);
  const useHint2Explicit = state.hintsUsed >= 1 && !state.clarificationUsed;

  if (explicitHelp && currentTurn < 3) {
    return {
      inputType: "help_request",
      assessment: "insufficient_evidence",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: ["ITERATION_TRACE"],
      suggestedAction: "hint",
      tutorMessage: useHint2Explicit ? pedagogy.hint2 : pedagogy.hint1,
      nextStep: null,
    };
  }

  for (const misc of pedagogy.misconceptionPatterns) {
    if (misc.pattern.test(learnerMessage)) {
      if (currentTurn >= 3) {
        return {
          inputType: "learning_attempt",
          assessment: "partial",
          requiresClarification: false,
          evidence: [],
          misconceptions: [
            {
              type: "INCOMPLETE_TRACE",
              affectedCompetency: "ITERATION_TRACE",
              description: misc.label,
              learnerQuote: learnerMessage.slice(0, 180),
            },
          ],
          missingCompetencies: ["ITERATION_TRACE"],
          suggestedAction: "show_solution",
          tutorMessage: pedagogy.solution.explanation,
          nextStep: pedagogy.nextStep,
        };
      }
      return {
        inputType: "learning_attempt",
        assessment: "incorrect",
        requiresClarification: false,
        evidence: [],
        misconceptions: [
          {
            type: "LINEAR_SEARCH",
            affectedCompetency: "ITERATION_TRACE",
            description: misc.label,
            learnerQuote: learnerMessage.slice(0, 180),
          },
        ],
        missingCompetencies: ["ITERATION_TRACE"],
        suggestedAction: "hint",
        tutorMessage: misc.hint,
        nextStep: null,
      };
    }
  }

  const matched = pedagogy.requiredTokens.filter((t) => t.pattern.test(combined));
  const missing = pedagogy.requiredTokens.filter((t) => !t.pattern.test(combined));

  if (missing.length === 0 && matched.length > 0) {
    return {
      inputType: "learning_attempt",
      assessment: "correct",
      requiresClarification: false,
      evidence: [
        {
          competencyId: "ITERATION_TRACE",
          status: "demonstrated",
          learnerQuote: learnerMessage.slice(0, 180),
          sourceTurn: currentTurn,
          summary: `Demonstrated key reasoning steps: ${matched.map((m) => m.label).join(", ")}.`,
        },
      ],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "complete_correct",
      tutorMessage: `Excellent work! You clearly reasoned through ${matched.map((m) => m.label).join(", ")}.`,
      nextStep: pedagogy.nextStep,
    };
  }

  if (currentTurn >= 3) {
    return {
      inputType: "learning_attempt",
      assessment: "partial",
      requiresClarification: false,
      evidence: [],
      misconceptions: [
        {
          type: "INCOMPLETE_TRACE",
          affectedCompetency: "ITERATION_TRACE",
          description: `Missing reasoning elements: ${missing.map((m) => m.label).join(", ")}.`,
          learnerQuote: learnerMessage.slice(0, 180),
        },
      ],
      missingCompetencies: ["ITERATION_TRACE"],
      suggestedAction: "show_solution",
      tutorMessage: pedagogy.solution.explanation,
      nextStep: pedagogy.nextStep,
    };
  }

  if (currentTurn === 1 && learnerMessage.trim().length < 18 && !state.clarificationUsed) {
    return {
      inputType: "ambiguous",
      assessment: "insufficient_evidence",
      requiresClarification: true,
      evidence: [],
      misconceptions: [],
      missingCompetencies: ["ITERATION_TRACE"],
      suggestedAction: "clarify",
      tutorMessage: getSafeNeutralClarification(state.language),
      nextStep: null,
    };
  }

  const useHint2 = state.hintsUsed >= 1 && !state.clarificationUsed;
  return {
    inputType: "learning_attempt",
    assessment: "partial",
    requiresClarification: false,
    evidence: [],
    misconceptions: [
      {
        type: "INCOMPLETE_TRACE",
        affectedCompetency: "ITERATION_TRACE",
        description: `Missing reasoning elements: ${missing.map((m) => m.label).join(", ")}.`,
        learnerQuote: learnerMessage.slice(0, 180),
      },
    ],
    missingCompetencies: ["ITERATION_TRACE"],
    suggestedAction: "hint",
    tutorMessage: useHint2 ? pedagogy.hint2 : pedagogy.hint1,
    nextStep: null,
  };
}

function isFallbackFeatureQuestion(raw: string): boolean {
  const lower = raw.toLowerCase().trim();
  return /\b(cognitive\s+reasoning\s+map|misconception\s+repair\s+engine|visual\s+scratchpad|understanding\s+report|how\s+does\s+(?:tracewise|demo\s+mode|the\s+ai\s+tutor|the\s+trace\s+builder|code\s+lab)|what\s+can\s+tracewise\s+do|how\s+(?:is\s+my\s+)?privacy)\b/i.test(
    lower,
  );
}

function isFallbackOffTopic(raw: string, problemId = "bs-canonical"): boolean {
  const lower = raw.toLowerCase().trim();
  if (!lower) return false;

  const domainPattern =
    problemId === "bs-canonical"
      ? /\b(binary\s+search|low|high|mid|middle|target|index|indices|array|list|element|elements|half|halves|halving|divide|dividing|split|sorted|floor|compare|comparison|step|iteration|loop|found|find|locate|check|every|one\s+by\s+one|linear|sequential|left|right|range|pointer)\b/i
      : /\b(binary\s+search|pointer|pointers|window|stack|monotonic|queue|bfs|dfs|heap|min-?heap|dp|dynamic|recurrence|tree|bst|node|linked|cycle|slow|fast|prev|curr|next|low|high|mid|left|right|target|index|indices|array|sum|area|coin|coins|island|grid|visited|push|pop|temp|subarray|substring|rotated|sorted|hash|hashmap|hashset|map|set|brute|nested|loop|iterate|traverse|sort|linear|scan|element|elements|pair|complement)\b/i;
  const hindiDomainPattern =
    /(बाइनरी|इंडेक्स|मध्य|एलिमेंट|आधा|खोज|लो|हाई|मिड|टारगेट|लक्ष्य|क्रम|एरे|तुलना|सीमा)/;
  const problemNumbersPattern = /\b(0|1|2|3|4|5|6|7|8|9|11|12|15|16|17|23|31|38|42|49|56|69|71|72|73|74|75|76)\b/;
  const explicitUnrelatedPattern =
    /\b(quicksort|quick\s+sort|merge\s+sort|bubble\s+sort|heap\s+sort|dfs|bfs|dijkstra|linked\s+list|weather|recipe|joke|cricket|movie|poem|capital\s+of|how\s+are\s+you|hello|hi\s+there)\b/i;

  const hasDomainSignal = domainPattern.test(lower) || hindiDomainPattern.test(raw);
  const hasProblemNumber = problemNumbersPattern.test(lower);

  if (problemId === "bs-canonical" && explicitUnrelatedPattern.test(lower) && !hasDomainSignal) {
    return true;
  }

  const wordCount = lower.split(/\s+/).filter(Boolean).length;
  return wordCount >= 4 && !hasDomainSignal && !hasProblemNumber;
}
