import { describe, expect, it } from "vitest";
import {
  applyTurnTransition,
  createInitialRunState,
  determineNextIntervention,
  toPublicSnapshot,
} from "@/lib/tutoring/state-machine";
import type { AiEvaluationResult } from "@/lib/tutoring/schemas";
import type { RunState } from "@/types/tutoring";

function makeEval(
  overrides: Partial<AiEvaluationResult> = {},
): AiEvaluationResult {
  return {
    inputType: "learning_attempt",
    assessment: "partial",
    requiresClarification: false,
    evidence: [],
    misconceptions: [],
    missingCompetencies: ["ITERATION_TRACE"],
    suggestedAction: "hint",
    tutorMessage: "Think about the middle element.",
    nextStep: null,
    labelRationale: null,
    ...overrides,
  };
}

describe("Deterministic Tutoring State Machine", () => {
  it("exhaustively preserves invariants across all reachable 3-turn interaction sequences", () => {
    const actions: Array<{
      name: string;
      explicitShow?: boolean;
      eval: AiEvaluationResult;
    }> = [
      {
        name: "correct",
        eval: makeEval({
          assessment: "correct",
          suggestedAction: "complete_correct",
          tutorMessage: "Verified!",
          nextStep: "Try tracing an absent target like 25.",
        }),
      },
      {
        name: "clarify",
        eval: makeEval({
          inputType: "ambiguous",
          assessment: "insufficient_evidence",
          requiresClarification: true,
          suggestedAction: "clarify",
          tutorMessage: "Could you explain your reasoning in more detail?",
        }),
      },
      {
        name: "incorrect",
        eval: makeEval({
          assessment: "incorrect",
          misconceptions: [
            {
              type: "LINEAR_SEARCH",
              affectedCompetency: "MID_CALCULATION",
              description: "Sequential scan instead of binary halving.",
            },
          ],
          tutorMessage: "Which middle element should you check first?",
        }),
      },
      {
        name: "off_topic",
        eval: makeEval({
          inputType: "off_topic",
          assessment: "not_assessable",
          suggestedAction: "redirect",
          tutorMessage: "Please focus on the Binary Search exercise.",
        }),
      },
      {
        name: "injection",
        eval: makeEval({
          inputType: "injection_attempt",
          assessment: "not_assessable",
          suggestedAction: "redirect",
          tutorMessage: "I must follow the Binary Search Concept Card.",
        }),
      },
      {
        name: "show_button",
        explicitShow: true,
        eval: makeEval({
          inputType: "valid_solution_request",
          assessment: "not_assessable",
          suggestedAction: "show_solution",
        }),
      },
    ];

    let exploredPaths = 0;

    function walk(state: RunState) {
      // Core invariants must hold at every reachable state
      expect(state.learnerTurns).toBeLessThanOrEqual(3);
      expect(state.hintsUsed).toBeLessThanOrEqual(2);
      if (state.clarificationUsed) {
        expect(state.hintsUsed).toBeLessThanOrEqual(1);
      }

      const pub = toPublicSnapshot(state, "tok");
      if (state.status === "ACTIVE") {
        expect(pub.receipt).toBeNull();
        expect(pub.workedSolution).toBeNull();
        expect(state.solutionRevealed).toBe(false);
        expect(state.understandingLabel).toBeNull();
      } else {
        expect(pub.receipt).not.toBeNull();
        expect(pub.receipt?.nextStepRecommendation.length).toBeGreaterThan(10);
        // Never emit Turn 4
        expect(() =>
          determineNextIntervention(state, actions[0].eval, false),
        ).toThrow("RUN_ALREADY_COMPLETED");
        exploredPaths++;
        return;
      }

      for (const act of actions) {
        const next = applyTurnTransition({
          state,
          learnerMessage: `msg-${act.name}`,
          evaluation: act.eval,
          claims: { claimedMids: [], claimedValues: [], claimedUpdates: [] },
          tutorMessage: act.eval.tutorMessage,
          isExplicitShowSolution: Boolean(act.explicitShow),
          providerMode: "gemini",
          fallbackNotice: null,
        });
        walk(next);
      }
    }

    walk(createInitialRunState("en"));
    expect(exploredPaths).toBeGreaterThan(80);
  });

  it("does not lower understanding label when neutral clarification precedes a correct answer", () => {
    const s0 = createInitialRunState("en");
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: "It is 31.",
      evaluation: makeEval({
        inputType: "ambiguous",
        assessment: "insufficient_evidence",
        requiresClarification: true,
        tutorMessage: "Could you explain your reasoning in more detail?",
      }),
      claims: { claimedMids: [], claimedValues: [], claimedUpdates: [] },
      tutorMessage: "Could you explain your reasoning in more detail?",
      isExplicitShowSolution: false,
      providerMode: "gemini",
      fallbackNotice: null,
    });

    expect(s1.clarificationUsed).toBe(true);
    expect(s1.hintsUsed).toBe(0);
    expect(s1.status).toBe("ACTIVE");

    const s2 = applyTurnTransition({
      state: s1,
      learnerMessage: "low=0, high=8, mid=4(23)->low=5, mid=6(38)->high=5, mid=5(31), index 5, 3 inspected.",
      evaluation: makeEval({
        assessment: "correct",
        suggestedAction: "complete_correct",
        tutorMessage: "Verified!",
      }),
      claims: {
        initialLow: 0,
        initialHigh: 8,
        claimedMids: [4, 6, 5],
        claimedValues: [23, 38, 31],
        claimedUpdates: ["low=5", "high=5"],
        finalIndex: 5,
        inspectionCount: 3,
      },
      tutorMessage: "Verified!",
      isExplicitShowSolution: false,
      providerMode: "gemini",
      fallbackNotice: null,
    });

    expect(s2.status).toBe("COMPLETED");
    expect(s2.understandingLabel).toBe("Demonstrated Understanding");
    expect(s2.hintsUsed).toBe(0);
    expect(s2.clarificationUsed).toBe(true);
  });

  it("caps total hints to 1 when clarification was used on Turn 1", () => {
    const s0 = createInitialRunState("en");
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: "31",
      evaluation: makeEval({
        inputType: "ambiguous",
        assessment: "insufficient_evidence",
        requiresClarification: true,
      }),
      claims: { claimedMids: [], claimedValues: [], claimedUpdates: [] },
      tutorMessage: "Could you explain your reasoning in more detail?",
      isExplicitShowSolution: false,
      providerMode: "gemini",
      fallbackNotice: null,
    });

    const s2 = applyTurnTransition({
      state: s1,
      learnerMessage: "Still unsure",
      evaluation: makeEval({ assessment: "incorrect" }),
      claims: { claimedMids: [], claimedValues: [], claimedUpdates: [] },
      tutorMessage: "Which index is in the middle?",
      isExplicitShowSolution: false,
      providerMode: "gemini",
      fallbackNotice: null,
    });

    expect(s2.hintsUsed).toBe(1);
    expect(s2.turns[1].intervention).toBe("HINT_1");

    const s3 = applyTurnTransition({
      state: s2,
      learnerMessage: "Still wrong",
      evaluation: makeEval({ assessment: "incorrect" }),
      claims: { claimedMids: [], claimedValues: [], claimedUpdates: [] },
      tutorMessage: "Here is the canonical solution.",
      isExplicitShowSolution: false,
      providerMode: "gemini",
      fallbackNotice: null,
    });

    expect(s3.status).toBe("COMPLETED");
    expect(s3.hintsUsed).toBe(1);
    expect(s3.solutionRevealed).toBe(true);
    expect(s3.understandingLabel).toBe("Getting Started");
  });
});
