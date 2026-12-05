# TraceWise — System Architecture

## 1. Architectural Principle: Deterministic Rules Control, Generative AI Diagnoses

TraceWise separates **pedagogical diagnosis & Socratic coaching** (Generative AI) from **policy enforcement, turn/hint accounting, label derivation, and disclosure gating** (deterministic TypeScript on the server). This guarantees that even adversarial inputs, prompt injections, partial/incomplete answers, or LLM slip-ups cannot violate the 3-turn, 2-hint, 1-clarification, or worked-solution disclosure rules.

```mermaid
flowchart LR
    UI["Client Workspace (React 19 / Next.js App Router)"] -->|"POST /api/tutor {runId, revision, runToken, action, message, language}"| API["API Route (/api/tutor)"]
    API --> Lock["Session Seal/Verify (AES-256-GCM) & withRunLock"]
    Lock --> Pre["Pre-Classifier (empty / injection / valid solution request)"]
    Pre --> AI["AI Provider (@google/genai Gemini 2.5 Flash -> OpenRouter -> Conservative Fallback)"]
    AI --> Reconcile["Deterministic Verifier (extractLearnerTraceClaims + reconcileAiEvaluation)"]
    Reconcile --> Gate["Stage-Aware Disclosure Policy (validateDisclosureSafety)"]
    Gate -->|"Retry once on leak / substitute safe template"| SM["Deterministic State Machine (applyTurnTransition)"]
    SM --> Snapshot["toPublicSnapshot (Redacts workedSolution until COMPLETED/revealed)"]
    Snapshot -->|"Fresh revision + runToken"| UI
```

## 2. Server-Only Secret & Spoiler Boundaries

- **Canonical Worked Solution Isolation:** [`src/lib/tutoring/reference-solution.server.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/reference-solution.server.ts) imports `"server-only"`. Neither Next.js client bundles nor initial HTML SSR payloads contain the canonical steps `[4, 6, 5]`, values `[23, 38, 31]`, or solution narrative before authorization.
- **Encrypted Client-Safe Session Tokens:** [`src/lib/tutoring/session-store.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/session-store.ts) seals `RunState` with AES-256-GCM (`sealRunState` / `unsealRunState`), ensuring serverless compatibility while preventing client-side tampering or solution inspection.
- **Concurrency & Stale-Response Protection:** [`withRunLock`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/session-store.ts) enforces `(runId, revision)` compare-and-swap locking on the server, while [`TraceWiseApp.tsx`](file:///Users/ayushmishra/Downloads/PromptXwar/src/components/TraceWiseApp.tsx) tracks active `runId` + `AbortController` so clicking **Start New Run** cancels/ignores stale in-flight responses.
- **Neutral Pre-Reveal Visualizer:** [`BinarySearchVisualizer.tsx`](file:///Users/ayushmishra/Downloads/PromptXwar/src/components/BinarySearchVisualizer.tsx) keeps all array indices neutral during active runs (optionally echoing only positions explicitly claimed by the learner) and unlocks step-by-step `Prev` / `Play` / `Next` / `Restart` playback only once `workedSolution` is authorized and returned.

## 3. Core Module Map

| Layer | File | Responsibility |
|---|---|---|
| **Domain Types** | [`src/types/tutoring.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/types/tutoring.ts) | `RunState`, `PublicRunSnapshot`, `UnderstandingReceiptData`, `CanonicalSolutionPayload` |
| **Concept Card** | [`src/lib/tutoring/concept-card.public.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/concept-card.public.ts) | Public Binary Search Concept Card (EN/HI), `[3,8,12,17,23,31,38,42,56]`, target `31`, caps |
| **Canonical Rubric** | [`src/lib/tutoring/reference-solution.server.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/reference-solution.server.ts) | Server-only canonical trace, extensions, final index `5`, inspections `3` |
| **Verifier** | [`src/lib/tutoring/deterministic-verifier.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/deterministic-verifier.ts) | Pre-submission safety checks, trace claim parser, contradiction checks, AI reconciliation |
| **Disclosure Policy** | [`src/lib/tutoring/disclosure-policy.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/disclosure-policy.ts) | Stage-aware leak checks + safe templates (`NEUTRAL_CLARIFICATION`, `REDIRECT`, `HINT_1`, `HINT_2`) |
| **State Machine** | [`src/lib/tutoring/state-machine.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/state-machine.ts) | Turn/hint/clarification transitions, understanding label derivation, Understanding Receipt synthesis |
| **AI Provider & Fallback** | [`src/lib/ai/provider.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/ai/provider.ts), [`src/lib/ai/prompts.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/ai/prompts.ts), [`src/lib/tutoring/fallback.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/lib/tutoring/fallback.ts) | Primary `@google/genai`, OpenRouter fallback, disclosure-retry, conservative Concept Card fallback |
| **API Routes** | [`src/app/api/runs/route.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/app/api/runs/route.ts), [`src/app/api/tutor/route.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/app/api/tutor/route.ts), [`src/app/api/health/route.ts`](file:///Users/ayushmishra/Downloads/PromptXwar/src/app/api/health/route.ts) | Stateless/locked session start, turn submission, health status |
| **UI Workspace** | [`src/components/`](file:///Users/ayushmishra/Downloads/PromptXwar/src/components/TraceWiseApp.tsx) | Immediate 2-column workspace, Free Text + Trace Table composer, Understanding Receipt |
