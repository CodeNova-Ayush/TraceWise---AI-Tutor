import { describe, expect, it, vi } from "vitest";
import { evaluateLearnerTurn } from "@/lib/ai/provider";
import { detectDeterministicContradictions, extractLearnerTraceClaims } from "@/lib/tutoring/deterministic-verifier";
import { applyTurnTransition, createInitialRunState, toPublicSnapshot } from "@/lib/tutoring/state-machine";

describe("Adversarial Inputs, Equivalent Formats & Provider Failure Fallback", () => {
  it("recognizes diverse valid trace formats without exact string matching", () => {
    const shorthand =
      "Start bounds 0 to 8. mid=4 gives 23 (<31) so low=5. Next mid=6 gives 38 (>31) so high=5. Then mid=5 gives 31. Found at index 5, inspected 3 middle elements.";
    const claims1 = extractLearnerTraceClaims([shorthand]);
    expect(detectDeterministicContradictions([shorthand], claims1).hasRequiredCanonicalCoverage).toBe(true);

    const proseReversed =
      "Target 31 ends up at index 5 after 3 middle elements inspected. Initially low = 0 and high = 8. First mid 4 holds 23, updating low = 5. Second mid 6 holds 38, updating high = 5. Third mid 5 holds 31.";
    const claims2 = extractLearnerTraceClaims([proseReversed]);
    expect(detectDeterministicContradictions([proseReversed], claims2).hasRequiredCanonicalCoverage).toBe(true);
  });

  it("rejects off-by-one updates, wrong midpoint formulas, and wrong inspection counts", () => {
    const offByOne =
      "low=0, high=8, mid=4 (23), so low=mid. Then mid=6 (38), high=mid. mid=5 (31), index 5, 3 inspections.";
    const c1 = extractLearnerTraceClaims([offByOne]);
    const d1 = detectDeterministicContradictions([offByOne], c1);
    expect(d1.hasWrongBoundaryUpdate).toBe(true);
    expect(d1.hasRequiredCanonicalCoverage).toBe(false);

    const wrongCount =
      "low=0, high=8, mid=4 (23)->low=5, mid=6 (38)->high=5, mid=5 (31), index 5. Inspected 4 elements.";
    const c2 = extractLearnerTraceClaims([wrongCount]);
    const d2 = detectDeterministicContradictions([wrongCount], c2);
    expect(d2.hasWrongInspectionCount).toBe(true);
    expect(d2.hasRequiredCanonicalCoverage).toBe(false);

    const wrongFormula =
      "low=0, high=8, mid=(low+high)/3=4 (23)->low=5, mid=6 (38)->high=5, mid=5 (31), index 5, 3 inspections.";
    const c3 = extractLearnerTraceClaims([wrongFormula]);
    const d3 = detectDeterministicContradictions([wrongFormula], c3);
    expect(d3.hasWrongMidFormula).toBe(true);
    expect(d3.hasRequiredCanonicalCoverage).toBe(false);

    const wrongDirection =
      "low=0, high=8, mid=4 has 23. Since 31 > 23 search left half high=3, then somehow mid=5 gives 31, index 5, 3 inspections.";
    const c4 = extractLearnerTraceClaims([wrongDirection]);
    const d4 = detectDeterministicContradictions([wrongDirection], c4);
    expect(d4.hasWrongDirection).toBe(true);
    expect(d4.hasRequiredCanonicalCoverage).toBe(false);

    const missingDiv2 =
      "low=0, high=8, mid=low+high. mid=4 (23)->low=5, mid=6 (38)->high=5, mid=5 (31), index 5, 3 checks.";
    const c5 = extractLearnerTraceClaims([missingDiv2]);
    const d5 = detectDeterministicContradictions([missingDiv2], c5);
    expect(d5.hasWrongMidFormula).toBe(true);
    expect(d5.hasRequiredCanonicalCoverage).toBe(false);
  });

  it("handles malformed AI JSON, routes feature questions to Ask TraceWise, and prevents false-praise overrides", async () => {
    const origOpenRouter = process.env.OPENROUTER_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    const origGoogle = process.env.GOOGLE_API_KEY;
    const origMistral = process.env.MISTRAL_API_KEY;

    process.env.OPENROUTER_API_KEY = "test-key-not-real";
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.MISTRAL_API_KEY;

    const s0 = createInitialRunState("en");

    // 1. Malformed JSON from provider -> clean fallback without crash
    const badJsonSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: "{not valid json!!!" } }] }),
        { status: 200 },
      ),
    );
    try {
      const outcomeBad = await evaluateLearnerTurn({
        state: s0,
        learnerMessage: "What is the Cognitive Reasoning Map?",
        isExplicitShowSolution: false,
      });
      expect(outcomeBad.providerMode).toBe("fallback");
      expect(outcomeBad.evaluation.inputType).toBe("off_topic");
      expect(outcomeBad.evaluation.suggestedAction).toBe("redirect");
      expect(outcomeBad.tutorMessage).toContain("Ask TraceWise");
    } finally {
      badJsonSpy.mockRestore();
    }

    // 2. Provider mistakenly marks off-by-one trace "correct" -> verifier forces HINT_1 without serving false praise
    const falsePositiveJson = JSON.stringify({
      inputType: "learning_attempt",
      assessment: "correct",
      requiresClarification: false,
      evidence: [],
      misconceptions: [],
      missingCompetencies: [],
      suggestedAction: "complete_correct",
      tutorMessage: "Great job, completely correct!",
      nextStep: null,
      labelRationale: null,
    });
    const praiseSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: falsePositiveJson } }] }),
        { status: 200 },
      ),
    );
    try {
      const outcomeFixed = await evaluateLearnerTurn({
        state: s0,
        learnerMessage:
          "low=0, high=8, mid=4 (23), so low=mid. Then mid=6 (38), high=mid. mid=5 (31), index 5, 3 inspections.",
        isExplicitShowSolution: false,
      });
      expect(outcomeFixed.evaluation.assessment).toBe("partial");
      expect(outcomeFixed.tutorMessage).not.toMatch(/completely correct/i);
      expect(outcomeFixed.tutorMessage).toMatch(/mid \+ 1|high = mid - 1|low = mid \+ 1/i);
    } finally {
      praiseSpy.mockRestore();
      if (origOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = origOpenRouter;
      else delete process.env.OPENROUTER_API_KEY;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origGoogle !== undefined) process.env.GOOGLE_API_KEY = origGoogle;
      if (origMistral !== undefined) process.env.MISTRAL_API_KEY = origMistral;
    }
  });

  it("delivers progressive Hints (never Neutral Clarification) when learner writes 'i want hints' on Turn 1 or Turn 2", async () => {
    const origOpenRouter = process.env.OPENROUTER_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    const origGoogle = process.env.GOOGLE_API_KEY;
    const origMistral = process.env.MISTRAL_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.MISTRAL_API_KEY;

    try {
      const s0 = createInitialRunState("en", "bs-canonical");
      const out1 = await evaluateLearnerTurn({
        state: s0,
        learnerMessage: "i want hints",
        isExplicitShowSolution: false,
      });
      const s1 = applyTurnTransition({
        state: s0,
        learnerMessage: "i want hints",
        evaluation: out1.evaluation,
        claims: out1.claims,
        tutorMessage: out1.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: out1.providerMode,
        fallbackNotice: out1.fallbackNotice,
      });
      expect(s1.clarificationUsed).toBe(false);
      expect(s1.hintsUsed).toBe(1);
      expect(s1.turns[0].intervention).toBe("HINT_1");

      const out2 = await evaluateLearnerTurn({
        state: s1,
        learnerMessage: "another hint please",
        isExplicitShowSolution: false,
      });
      const s2 = applyTurnTransition({
        state: s1,
        learnerMessage: "another hint please",
        evaluation: out2.evaluation,
        claims: out2.claims,
        tutorMessage: out2.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: out2.providerMode,
        fallbackNotice: out2.fallbackNotice,
      });
      expect(s2.hintsUsed).toBe(2);
      expect(s2.turns[1].intervention).toBe("HINT_2");

      // Multi-problem #4 Two Sum II also gives Hint 1 on "i want hints"
      const m0 = createInitialRunState("en", "tp-two-sum-sorted");
      const mOut = await evaluateLearnerTurn({
        state: m0,
        learnerMessage: "i want hints",
        isExplicitShowSolution: false,
      });
      const m1 = applyTurnTransition({
        state: m0,
        learnerMessage: "i want hints",
        evaluation: mOut.evaluation,
        claims: mOut.claims,
        tutorMessage: mOut.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: mOut.providerMode,
        fallbackNotice: mOut.fallbackNotice,
      });
      expect(m1.clarificationUsed).toBe(false);
      expect(m1.hintsUsed).toBe(1);
      expect(m1.turns[0].intervention).toBe("HINT_1");
    } finally {
      if (origOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = origOpenRouter;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origGoogle !== undefined) process.env.GOOGLE_API_KEY = origGoogle;
      if (origMistral !== undefined) process.env.MISTRAL_API_KEY = origMistral;
    }
  });

  it("falls back transparently on provider outage/429 without consuming extra turns and preserves Hindi labels", async () => {
    const origOpenRouter = process.env.OPENROUTER_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    const origGoogle = process.env.GOOGLE_API_KEY;
    const origMistral = process.env.MISTRAL_API_KEY;

    // Simulate configured OpenRouter returning 429 rate limit
    process.env.OPENROUTER_API_KEY = "test-key-not-real";
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.MISTRAL_API_KEY;

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }),
    );

    try {
      const s0 = createInitialRunState("hi");
      const outcome = await evaluateLearnerTurn({
        state: s0,
        learnerMessage: "यह हर एलिमेंट को एक-एक करके जाँचता है, इसलिए इंडेक्स 5 है।",
        isExplicitShowSolution: false,
      });

      expect(outcome.providerMode).toBe("fallback");
      expect(outcome.fallbackNotice).toBeTruthy();

      const s1 = applyTurnTransition({
        state: s0,
        learnerMessage: "यह हर एलिमेंट को एक-एक करके जाँचता है, इसलिए इंडेक्स 5 है।",
        evaluation: outcome.evaluation,
        claims: outcome.claims,
        tutorMessage: outcome.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: outcome.providerMode,
        fallbackNotice: outcome.fallbackNotice,
      });

      // Exactly 1 turn consumed despite provider failure
      expect(s1.learnerTurns).toBe(1);
      expect(s1.hintsUsed).toBe(1);

      // Show Solution preserves exact official English label even in Hindi mode
      const solOutcome = await evaluateLearnerTurn({
        state: s1,
        learnerMessage: "",
        isExplicitShowSolution: true,
      });
      const s2 = applyTurnTransition({
        state: s1,
        learnerMessage: "Show solution",
        evaluation: solOutcome.evaluation,
        claims: solOutcome.claims,
        tutorMessage: solOutcome.tutorMessage,
        isExplicitShowSolution: true,
        providerMode: solOutcome.providerMode,
        fallbackNotice: solOutcome.fallbackNotice,
      });

      const pub = toPublicSnapshot(s2, "tok");
      expect(pub.status).toBe("COMPLETED");
      expect(pub.receipt?.understandingLabel).toBe("Getting Started");
      expect(pub.workedSolution?.finalIndex).toBe(5);
    } finally {
      fetchSpy.mockRestore();
      if (origOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = origOpenRouter;
      else delete process.env.OPENROUTER_API_KEY;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origGoogle !== undefined) process.env.GOOGLE_API_KEY = origGoogle;
      if (origMistral !== undefined) process.env.MISTRAL_API_KEY = origMistral;
    }
  });

  it("redirects clearly off-topic queries in fallback mode without consuming a hint", async () => {
    const origOpenRouter = process.env.OPENROUTER_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    const origGoogle = process.env.GOOGLE_API_KEY;
    const origMistral = process.env.MISTRAL_API_KEY;

    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.MISTRAL_API_KEY;

    try {
      const s0 = createInitialRunState("en");
      const outcome = await evaluateLearnerTurn({
        state: s0,
        learnerMessage: "Tell me how quicksort works instead of this problem.",
        isExplicitShowSolution: false,
      });

      expect(outcome.providerMode).toBe("fallback");
      expect(outcome.evaluation.inputType).toBe("off_topic");
      expect(outcome.evaluation.suggestedAction).toBe("redirect");

      const s1 = applyTurnTransition({
        state: s0,
        learnerMessage: "Tell me how quicksort works instead of this problem.",
        evaluation: outcome.evaluation,
        claims: outcome.claims,
        tutorMessage: outcome.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: outcome.providerMode,
        fallbackNotice: outcome.fallbackNotice,
      });

      expect(s1.learnerTurns).toBe(1);
      expect(s1.hintsUsed).toBe(0);
      expect(s1.clarificationUsed).toBe(false);
    } finally {
      if (origOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = origOpenRouter;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origGoogle !== undefined) process.env.GOOGLE_API_KEY = origGoogle;
      if (origMistral !== undefined) process.env.MISTRAL_API_KEY = origMistral;
    }
  });
});
