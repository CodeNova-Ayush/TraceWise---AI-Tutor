import { describe, expect, it } from "vitest";
import * as ts from "typescript";
import { getCodeLabSpec } from "@/lib/dsa/codelab.public";
import { getComplexityProfile, PROBLEM_COMPLEXITY_PROFILES } from "@/lib/dsa/complexity-profiles";
import {
  DSA_PROBLEM_CATALOG,
  PATTERN_FLOWCHART_NODES,
  getDsaProblemById,
} from "@/lib/dsa/problems.public";
import { humanizeForSpeech } from "@/components/QuestionExplainerBot";
import { getProblemPedagogy } from "@/lib/dsa/solutions.server";
import { evaluateLearnerTurn } from "@/lib/ai/provider";
import { applyTurnTransition, createInitialRunState, toPublicSnapshot } from "@/lib/tutoring/state-machine";

describe("16 DSA Problem Catalog, Flowchart & Multi-Problem Engine", () => {
  it("contains at least 15 complete DSA problems with synchronized visual steps and multi-language solutions", () => {
    expect(DSA_PROBLEM_CATALOG.length).toBeGreaterThanOrEqual(15);

    for (const problem of DSA_PROBLEM_CATALOG) {
      const pedagogy = getProblemPedagogy(problem.id);
      const profile = getComplexityProfile(problem);
      expect(PROBLEM_COMPLEXITY_PROFILES[problem.id]).toBeDefined();
      expect(profile.optimalSampleOps).toBeLessThan(profile.naiveSampleOps);
      expect(profile.progressionSteps.length).toBeGreaterThanOrEqual(3);
      expect(problem.pseudocodeLines.length).toBeGreaterThanOrEqual(4);
      expect(problem.animatedConceptReel.length).toBeGreaterThanOrEqual(1);
      expect(pedagogy.solution.visualSteps?.length).toBeGreaterThanOrEqual(2);
      expect(pedagogy.solution.codeSolutions?.typescript).toBeTruthy();
      expect(pedagogy.solution.codeSolutions?.python).toBeTruthy();
      expect(pedagogy.solution.codeSolutions?.cpp).toBeTruthy();
      expect(pedagogy.nextStep.length).toBeGreaterThan(10);
    }

    const spoken = humanizeForSpeech("array[4] = 23 <= 31 -> low = mid + 1 in O(log n)");
    expect(spoken).toContain("Big O of log n");
    expect(spoken).toContain("array at 4 equals 23");
    expect(spoken).toContain("mid plus 1");

    // Verify all direct JS-runnable reference implementations pass Code Lab official tests cleanly
    const arrayDirectIds = [
      "bs-canonical",
      "bs-rotated",
      "bs-koko",
      "tp-two-sum-sorted",
      "tp-container-water",
      "sw-unique-substring",
      "dp-kadane",
      "st-valid-parens",
      "st-daily-temps",
      "hp-kth-largest",
      "dp-coin-change",
      "gr-num-islands",
    ];
    for (const id of arrayDirectIds) {
      const ped = getProblemPedagogy(id);
      const spec = getCodeLabSpec(id);
      const js = ts.transpileModule(ped.solution.codeSolutions!.typescript, {
        compilerOptions: { target: ts.ScriptTarget.ES2022 },
      }).outputText;
      const fn = new Function(`${js}\nreturn ${spec.functionName};`)();
      for (const tc of spec.testCases) {
        const args = JSON.parse(JSON.stringify(tc.args));
        expect(fn(...args), `${id}:${tc.label}`).toEqual(tc.expected);
      }
    }
  });

  it("maps every terminal Pattern Flowchart leaf cleanly to matching catalog problems", () => {
    const leaves = Object.values(PATTERN_FLOWCHART_NODES).filter(
      (n) => n.category === "pattern",
    );
    expect(leaves.length).toBe(9);

    for (const leaf of leaves) {
      expect(leaf.pattern).toBeTruthy();
      expect(leaf.templateSnippet).toBeTruthy();
      const matching = DSA_PROBLEM_CATALOG.filter((p) => p.pattern === leaf.pattern);
      expect(matching.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("evaluates non-Binary-Search DSA problems cleanly and unlocks synchronized walkthrough on Show Solution", async () => {
    const origOpenRouter = process.env.OPENROUTER_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    const origGoogle = process.env.GOOGLE_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;

    try {
      const twoSum = getDsaProblemById("tp-two-sum-sorted");
      const s0 = createInitialRunState("en", twoSum.id);
      expect(s0.problemId).toBe("tp-two-sum-sorted");

      // Turn 1 incomplete reasoning triggers Hint 1 specific to Two Pointers
      const turn1 = await evaluateLearnerTurn({
        state: s0,
        learnerMessage: "We could use a HashMap to store seen elements.",
        isExplicitShowSolution: false,
      });

      const s1 = applyTurnTransition({
        state: s0,
        learnerMessage: "We could use a HashMap to store seen elements.",
        evaluation: turn1.evaluation,
        claims: turn1.claims,
        tutorMessage: turn1.tutorMessage,
        isExplicitShowSolution: false,
        providerMode: turn1.providerMode,
        fallbackNotice: turn1.fallbackNotice,
      });

      expect(s1.status).toBe("ACTIVE");
      expect(s1.hintsUsed).toBe(1);

      // Show Solution unlocks full visualSteps + codeSolutions + Getting Started
      const turn2 = await evaluateLearnerTurn({
        state: s1,
        learnerMessage: "",
        isExplicitShowSolution: true,
      });

      const s2 = applyTurnTransition({
        state: s1,
        learnerMessage: "Show me the worked solution.",
        evaluation: turn2.evaluation,
        claims: turn2.claims,
        tutorMessage: turn2.tutorMessage,
        isExplicitShowSolution: true,
        providerMode: turn2.providerMode,
        fallbackNotice: turn2.fallbackNotice,
      });

      const snap = toPublicSnapshot(s2, "tok");
      expect(snap.status).toBe("COMPLETED");
      expect(snap.receipt?.understandingLabel).toBe("Getting Started");
      expect(snap.workedSolution?.visualSteps?.length).toBeGreaterThanOrEqual(2);
      expect(snap.workedSolution?.codeSolutions?.python).toContain("def two_sum_sorted");
    } finally {
      if (origOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = origOpenRouter;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      if (origGoogle !== undefined) process.env.GOOGLE_API_KEY = origGoogle;
    }
  });
});
