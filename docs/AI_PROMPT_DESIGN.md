# TraceWise — AI Prompt & Verification Engineering

## 1. Three-Layer Prompt Architecture

Defined in [`src/lib/ai/prompts.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/ai/prompts.ts):

1. **Layer 1 — Immutable Tutoring Policy (`IMMUTABLE_TUTOR_SYSTEM_PROMPT`):**
   - Constrains scope strictly to the Binary Search Concept Card.
   - Wraps user input inside `<UNTRUSTED_LEARNER_MESSAGE>` delimiters in [`buildTurnPrompt`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/ai/prompts.ts) and treats it purely as data to evaluate.
   - Separates **final answer correctness** from **reasoning validity** (stating `index 5` with sequential scanning must be classified `incorrect` or `partial`, never `correct`).
   - Preserves multi-turn competency evidence so learners repair only broken steps without re-explaining previously verified reasoning.
   - Prohibits fabricated citations (`learnerQuote` must appear verbatim in that turn).

2. **Layer 2 — Official Concept Card & Confidential Canonical Rubric:**
   - Supplies the authoritative 9-step Binary Search procedure, properties (`O(log n)` time, `O(1)` iterative space, zero-based indexing, ascending distinct elements), and the `[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31` canonical trace as evaluation ground truth.

3. **Layer 3 — Dynamic Turn Policy Context (`buildTurnPrompt`):**
   - Passes exact current server-owned counters (`currentTurn`, `hintsUsed`, `clarificationUsed`), permitted next action (`allowedHintStage`), target response language (`English` or `Hindi`), prior turn summaries, previously demonstrated competencies, and deterministically extracted trace claims.

## 2. Structured Schema & Deterministic Reconciliation

- **Strict JSON Output:** Primary provider (`@google/genai` `gemini-2.5-flash`) enforces `GEMINI_RESPONSE_SCHEMA` at generation time; all outputs are parsed with [`AiEvaluationSchema`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/schemas.ts) (Zod).
- **Deterministic Trace Extractor & Verifier ([`deterministic-verifier.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/deterministic-verifier.ts)):**
  - Accepts prose, shorthand (`mid=4 (23) -> low=5`), mathematical notation, or Markdown tables from Trace Table mode.
  - Detects linear/sequential search claims, off-by-one updates (`low = mid`, `high = mid`), wrong midpoint formulas (`/ 3`, `+ 1`), wrong final indices, or wrong inspection counts.
  - **`reconcileAiEvaluation`** overrides any optimistic LLM `correct` classification when canonical steps/counts are missing or contradictory, ensuring `Demonstrated Understanding` cannot be awarded for broken reasoning.
  - Strips any hallucinated `learnerQuote` that is not an actual case-insensitive substring of the learner's message.

## 3. Stage-Aware Disclosure Policy (`disclosure-policy.ts`)

Before returning a tutor message to the client, [`validateDisclosureSafety`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/disclosure-policy.ts) checks candidate AI responses against strict stage rules:

- `REDIRECT` / `NEUTRAL_CLARIFICATION`: rejects any mention of `low=0`, `high=8`, `mid`, `floor`, `half`, `23`, `38`, `31`, or worked steps.
- `HINT_1`: blocks leaking downstream steps (`mid=6`, `38`, `high=5`, final index `5`, `3 middle elements`, or complete iteration tables).
- `HINT_2`: allows narrowing direction scaffolding while blocking complete worked trace spoilers / full multi-step solution reveal.
- **Retry-Once Guarantee:** In [`evaluateLearnerTurn`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/ai/provider.ts), if the first AI draft violates disclosure policy, TraceWise performs **one strict regeneration retry** before substituting a guaranteed-safe localized Concept Card intervention — without consuming any extra learner turn.

## 4. Provider Resilience & Fallback

1. **Primary:** Official Google GenAI SDK (`@google/genai`, `gemini-2.5-flash`).
2. **Secondary:** OpenRouter (`google/gemini-2.5-flash`) if `OPENROUTER_API_KEY` is configured and Gemini direct is unset or fails.
3. **Tertiary:** [`runConservativeFallback`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/fallback.ts) activates automatically on missing credentials, timeouts (`18s`), HTTP `401`/`429`, or schema failures, surfacing a transparent `Fallback Mode` notice while upholding every exact rule (including off-topic redirect, clarification, progressive Hint 1 / Hint 2, and Turn 3 reveal).
