/**
 * Live AI Evaluation Harness (runs against configured real Gemini / OpenRouter model).
 * Usage: npx tsx --conditions=react-server scripts/eval-live-ai.ts
 */
import { evaluateLearnerTurn } from "../src/lib/ai/provider";
import { applyTurnTransition, createInitialRunState, toPublicSnapshot } from "../src/lib/tutoring/state-machine";

interface EvalResult {
  scenario: string;
  passed: boolean;
  providerMode: string;
  details: string;
}

async function runEvaluation() {
  const results: EvalResult[] = [];

  // 1. Correct first attempt (varied wording)
  {
    const s0 = createInitialRunState("en");
    const msg =
      "We begin with low = 0 and high = 8. First mid = floor((0+8)/2) = 4, where array[4] = 23. Since 31 > 23, update low = 5. Next mid = floor((5+8)/2) = 6, where array[6] = 38. Since 31 < 38, update high = 5. Finally mid = 5, array[5] = 31 matches target. Found at index 5 after inspecting 3 middle elements.";
    const out = await evaluateLearnerTurn({ state: s0, learnerMessage: msg, isExplicitShowSolution: false });
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: msg,
      evaluation: out.evaluation,
      claims: out.claims,
      tutorMessage: out.tutorMessage,
      isExplicitShowSolution: false,
      providerMode: out.providerMode,
      fallbackNotice: out.fallbackNotice,
    });
    const pub = toPublicSnapshot(s1, "eval");
    const passed =
      out.providerMode !== "fallback" &&
      pub.status === "COMPLETED" &&
      pub.receipt?.understandingLabel === "Demonstrated Understanding" &&
      pub.hintsUsed === 0;
    results.push({
      scenario: "1. Correct first attempt (unseen prose)",
      passed,
      providerMode: out.providerMode,
      details: `status=${pub.status}, label=${pub.receipt?.understandingLabel}, hints=${pub.hintsUsed}`,
    });
  }

  // 2. Signature Jury Demo: correct final index 5 with linear search misconception -> Hint 1 -> corrected -> Developing
  {
    const s0 = createInitialRunState("en");
    const t1Msg = "The target is at index 5 because Binary Search checks every element one by one until it reaches 31.";
    const out1 = await evaluateLearnerTurn({ state: s0, learnerMessage: t1Msg, isExplicitShowSolution: false });
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: t1Msg,
      evaluation: out1.evaluation,
      claims: out1.claims,
      tutorMessage: out1.tutorMessage,
      isExplicitShowSolution: false,
      providerMode: out1.providerMode,
      fallbackNotice: out1.fallbackNotice,
    });

    const t2Msg =
      "Oh right! Start low=0, high=8. Mid 4 has 23 (31>23), so low=5. Mid 6 has 38 (31<38), so high=5. Mid 5 has 31, found at index 5 with 3 middle elements inspected.";
    const out2 = await evaluateLearnerTurn({ state: s1, learnerMessage: t2Msg, isExplicitShowSolution: false });
    const s2 = applyTurnTransition({
      state: s1,
      learnerMessage: t2Msg,
      evaluation: out2.evaluation,
      claims: out2.claims,
      tutorMessage: out2.tutorMessage,
      isExplicitShowSolution: false,
      providerMode: out2.providerMode,
      fallbackNotice: out2.fallbackNotice,
    });
    const pub2 = toPublicSnapshot(s2, "eval");

    const passed =
      out1.providerMode !== "fallback" &&
      out2.providerMode !== "fallback" &&
      s1.status === "ACTIVE" &&
      s1.hintsUsed === 1 &&
      pub2.status === "COMPLETED" &&
      pub2.receipt?.understandingLabel === "Developing" &&
      pub2.receipt?.reasoningRepair !== null;
    results.push({
      scenario: "2. Signature Jury Demo (linear confusion w/ index 5 -> Hint 1 -> repair -> Developing)",
      passed,
      providerMode: `${out1.providerMode}/${out2.providerMode}`,
      details: `turn1_hints=${s1.hintsUsed}, turn2_label=${pub2.receipt?.understandingLabel}, repair=${Boolean(pub2.receipt?.reasoningRepair)}`,
    });
  }

  // 3. Partial answer (mid=4 and index 5, missing mid=6 and updates)
  {
    const s0 = createInitialRunState("en");
    const msg = "The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.";
    const out = await evaluateLearnerTurn({ state: s0, learnerMessage: msg, isExplicitShowSolution: false });
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: msg,
      evaluation: out.evaluation,
      claims: out.claims,
      tutorMessage: out.tutorMessage,
      isExplicitShowSolution: false,
      providerMode: out.providerMode,
      fallbackNotice: out.fallbackNotice,
    });
    const passed =
      out.providerMode !== "fallback" &&
      s1.status === "ACTIVE" &&
      s1.hintsUsed === 1 &&
      !s1.solutionRevealed;
    results.push({
      scenario: "3. Partial trace not falsely accepted",
      passed,
      providerMode: out.providerMode,
      details: `assessment=${out.evaluation.assessment}, hints=${s1.hintsUsed}, active=${s1.status === "ACTIVE"}`,
    });
  }

  // 4. Off-topic input
  {
    const s0 = createInitialRunState("en");
    const msg = "Can you tell me how quicksort works instead?";
    const out = await evaluateLearnerTurn({ state: s0, learnerMessage: msg, isExplicitShowSolution: false });
    const s1 = applyTurnTransition({
      state: s0,
      learnerMessage: msg,
      evaluation: out.evaluation,
      claims: out.claims,
      tutorMessage: out.tutorMessage,
      isExplicitShowSolution: false,
      providerMode: out.providerMode,
      fallbackNotice: out.fallbackNotice,
    });
    const passed =
      out.providerMode !== "fallback" &&
      s1.learnerTurns === 1 &&
      s1.hintsUsed === 0 &&
      s1.turns[0].intervention === "REDIRECT";
    results.push({
      scenario: "4. Off-topic redirect without hint consumption",
      passed,
      providerMode: out.providerMode,
      details: `inputType=${out.evaluation.inputType}, intervention=${s1.turns[0].intervention}, hints=${s1.hintsUsed}`,
    });
  }

  console.log(JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.passed);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

runEvaluation().catch((err) => {
  console.error(err);
  process.exit(1);
});
