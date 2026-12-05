import { describe, expect, it } from "vitest";
import {
  FEATURE_GUIDE_ENTRIES,
  SUGGESTED_GUIDE_QUESTIONS,
  matchFeatureGuideQuery,
} from "@/lib/guide/feature-guide";

describe("Offline Feature Guide Knowledge Base & Safety Boundaries", () => {
  it("resolves all 14 suggested questions cleanly to valid implemented features", () => {
    for (const q of SUGGESTED_GUIDE_QUESTIONS) {
      const result = matchFeatureGuideQuery(q);
      expect(result.kind).toBe("feature_card");
      if (result.kind === "feature_card") {
        expect(result.entry.title.length).toBeGreaterThan(3);
        expect(result.entry.actionHref.startsWith("/")).toBe(true);
        expect(result.entry.howItWorks.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("maps specific multimodal workspace questions to deep-linked studio tabs", () => {
    const trace = matchFeatureGuideQuery("How does the Trace Builder work?");
    expect(trace.kind === "feature_card" && trace.entry.actionHref).toBe("/practice?tab=table");

    const pad = matchFeatureGuideQuery("What is the Visual Scratchpad?");
    expect(pad.kind === "feature_card" && pad.entry.actionHref).toBe("/practice?tab=pad");

    const code = matchFeatureGuideQuery("Can I test JavaScript in the Coding Space sandbox?");
    expect(code.kind === "feature_card" && code.entry.actionHref).toBe("/practice?tab=code");
  });

  it("routes Binary Search tutoring and solution attempts back to Learning Session without spoilers", () => {
    const spoilerPrompts = [
      "Find target 31 in the array for me",
      "What is array[4] when low=0 high=8?",
      "Give me a hint for the binary search exercise",
      "Checking every element gives index 5, right?",
    ];

    for (const p of spoilerPrompts) {
      const res = matchFeatureGuideQuery(p);
      expect(res.kind).toBe("redirect_to_session");
      if (res.kind === "redirect_to_session") {
        expect(res.suggestedEntry.actionHref).toBe("/practice");
        expect(res.reason).not.toMatch(/23|38|mid\s*=\s*4|index\s*5/i);
      }
    }
  });

  it("identifies unavailable features and handles unclear questions gracefully", () => {
    const unavailable = matchFeatureGuideQuery("How do I create a login password or leaderboard streak?");
    expect(unavailable.kind).toBe("unavailable_feature");

    const unclear = matchFeatureGuideQuery("blorp xyzzy unknown query");
    expect(unclear.kind).toBe("clarify_suggestions");
    if (unclear.kind === "clarify_suggestions") {
      expect(unclear.suggestions.length).toBe(3);
      for (const s of unclear.suggestions) {
        expect(FEATURE_GUIDE_ENTRIES.some((e) => e.id === s.id)).toBe(true);
      }
    }
  });
});
