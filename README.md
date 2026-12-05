<div align="center">

<img src="public/icon.svg" alt="TraceWise Logo" width="68" height="68" />

# TraceWise

### **Teach the reasoning. Not the answer.**

An intelligent, disclosure-safe AI Data Structures & Algorithms learning companion built for **PromptWars × PW IOI** (*Google for Developers × Hack2skill*).

[![Live App](https://img.shields.io/badge/Live%20Demo-tracewise20.vercel.app-C83E1B?style=for-the-badge&logo=vercel&logoColor=white)](https://tracewise20.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-111419?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-111419?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![Vitest](https://img.shields.io/badge/Vitest-28%2F28%20Passing-1A6B4A?style=for-the-badge&logo=vitest&logoColor=white)](#verification--test-results)
[![Playwright](https://img.shields.io/badge/Playwright-12%2F12%20Passing-1A6B4A?style=for-the-badge&logo=playwright&logoColor=white)](#verification--test-results)

<p>
  <a href="#visual-product-tour">Screenshots</a> •
  <a href="#why-tracewise-wins-vs-generic-chatbots">Why TraceWise</a> •
  <a href="#architecture--safety-pipeline">Architecture</a> •
  <a href="#official-challenge-governance">Official Rules</a> •
  <a href="#vercel--local-setup">Deploy on Vercel</a> •
  <a href="#requirement-traceability-matrix">Traceability</a>
</p>

<br />

<img src="docs/screenshots/01-hero-interval-engine.jpg" alt="TraceWise Retro-Terminal Hero & Live O(log n) Interval Engine" width="100%" />

</div>

---

## Executive Summary

Most AI study bots check whether a student typed the final answer (`"index 5"`) and immediately say *"Great job!"*—even when the learner used linear search or broken bounds.

**TraceWise reverses that model: AI diagnoses; application code governs; deterministic verification protects.**

Built around the official **Binary Search Concept Card** (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`, 0-based indexing) and expanded across **16 curated DSA problems (9 core patterns)**, TraceWise catches hidden misconceptions inside natural language, tables, drawings, and sandboxed code—without ever leaking solutions, breaking turn caps, or requiring login walls.

- **Chosen Vertical:** Educational Technology (EdTech) — *The AI Learning Companion ("Teach, Don't Tell")*
- **Primary AI + Resilient Fallback:** Official **Google Gemini** (`gemini-3.5-flash-lite`) → **Mistral AI** (`mistral-small-latest`) → **OpenRouter** → **Concept-Card Deterministic Engine**
- **Zero-Auth Stateless Privacy:** Sealed inside HTTP-only `AES-256-GCM` cookies (`deflateRawSync`) with revision locking and strict Next.js `server-only` solution isolation.

---

## Visual Product Tour

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/08-understanding-report-cog-map.png" alt="Understanding Report and 11-Skill Cognitive Reasoning Map" width="100%" />
      <br />
      <strong>1. Cognitive Reasoning Map & Understanding Report</strong><br />
      <sub>Maps 11 Binary Search skills with verbatim quote evidence, before/after misconception repairs, and exactly one Concept Card next step.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/05-algorithm-visualizer-trace.jpg" alt="Synchronized Algorithm Visualizer and Execution Trace" width="100%" />
      <br />
      <strong>2. Synchronized Visualizer & Execution Trace</strong><br />
      <sub>Step-by-step pointer array (<code>LOW</code>, <code>MID</code>, <code>HIGH</code>), live variable watches, playback speed controls, and line-highlighted pseudocode.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/07-reasoning-studio-feature-guide.png" alt="Multimodal Reasoning Studio and Minimal Ask TraceWise Feature Guide" width="100%" />
      <br />
      <strong>3. Multimodal Studio & Ask TraceWise Guide</strong><br />
      <sub>Write reasoning via Free Text, Voice (EN/HI), Trace Table, Code Lab, or Scratchpad—with an isolated Feature Guide that spends zero turns.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/06-concept-card-interval-lab.jpg" alt="Binary Search Concept Card and Interactive Interval Notebook" width="100%" />
      <br />
      <strong>4. Concept Explorer & Interval Notebook</strong><br />
      <sub>Official Concept Card reference with expandable chapters, reading tracker synced to the Dashboard, and interactive midpoint sliders.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/04-dsa-pattern-sheet.jpg" alt="16-Problem DSA Sheet with Pattern Filters" width="100%" />
      <br />
      <strong>5. 16-Problem DSA Pattern Sheet</strong><br />
      <sub>Filter across 9 interview patterns, bookmark problems for revision, and jump straight into live visualization or AI practice.</sub>
    </td>
    <td width="50%">
      <img src="docs/screenshots/02-system-architecture-gallery.jpg" alt="TraceWise System Architecture Modules" width="100%" />
      <br />
      <strong>6. Complexity Telemetry & Sandbox Architecture</strong><br />
      <sub>Synchronized <code>O(log n)</code> vs <code>O(n)</code> vs <code>O(n²)</code> complexity graphs, Pattern Decision Flowchart, and 350ms-guarded Web Worker Code Lab.</sub>
    </td>
  </tr>
</table>

<details>
<summary><strong>View Full 16-Problem Curriculum Grid</strong></summary>
<br />
<img src="docs/screenshots/03-16-problem-catalog.png" alt="16 DSA Problem Catalog Grid" width="100%" />
</details>

---

## Why TraceWise Wins vs. Generic Chatbots

| Capability | Generic AI Wrapper | **TraceWise Architecture** |
|---|---|---|
| **Right Final Index, Broken Logic** | Often marks `"index 5"` correct even with sequential scan logic | Deterministic verifier catches `LINEAR_SEARCH`, `OFF_BY_ONE`, `MID_CALCULATION`, `WRONG_DIRECTION`, and `INSPECTION_COUNT` and downgrades premature `correct` judgments |
| **Hint & Turn Discipline** | Unlimited chatting or accidental early answer reveals | Hard server limits (`3` turns, `2` progressive hints, `1` Turn-1 neutral clarification which caps hints at `1`) enforced outside model control |
| **Hallucinated Quotes** | Quotes rules the learner never wrote | Strips every `learnerQuote` and `extractedSteps` quote unless verified as a real substring of that exact learner turn |
| **Premature Solution Leaks** | Prompt injection or vague prompts trick the LLM | Pre-classifier + `<UNTRUSTED_LEARNER_MESSAGE>` isolation + stage-aware regex disclosure firewall with bounded 1-retry regeneration |
| **False Praise Protection** | Over-eager LLMs praise flawed traces | If deterministic verification downgrades an AI `"correct"` verdict, TraceWise retries or swaps in targeted Socratic guidance automatically |
| **Product Help vs. Tutoring** | Asking *"How does this app work?"* wastes tutoring messages | Dedicated **Ask TraceWise Feature Guide** runs independently with deep-linked `"Try it"` actions and never consumes turns or leaks answers |

---

## Architecture & Safety Pipeline

TraceWise keeps pedagogical logic, API credentials, and canonical solutions strictly server-side (`import "server-only"`), separating natural-language understanding from deterministic state transitions.

```mermaid
flowchart TD
    U["Learner Submits Attempt / Show Solution"] --> API["POST /api/tutor"]
    API --> SEC["Unseal AES-256-GCM Cookie + withRunLock(runId, revision)"]
    SEC --> PRE["Pre-Classifier: empty / injection_attempt / valid_solution_request"]
    PRE -->|"learning / ambiguous"| AI["Gemini 3.5 Flash Lite -> Mistral -> OpenRouter -> Fallback"]
    AI --> VER["Deterministic Verifier: trace extractor, contradiction guard, quote check"]
    VER --> DISC["Stage-Aware Disclosure Policy (1 retry on leak, else safe template)"]
    PRE -->|"deterministic policy branch"| SM["applyTurnTransition -> Official Label & 1 Next Step"]
    DISC --> SM
    SM --> PUB["toPublicSnapshot (workedSolution redacted unless authorized)"]

    FG["Ask TraceWise Feature Guide"] -.->|"Completely isolated · 0 turns consumed"| KB["Local Feature Knowledge Base + Deep-Links"]
```

### Key Architectural Guarantees

1. **Pre-Submission Classifier & Injection Firewall:** Intercepts `empty`, `valid_solution_request`, and prompt-injection payloads before hitting the LLM, while wrapping user text inside `<UNTRUSTED_LEARNER_MESSAGE>` delimiters ([`src/lib/tutoring/deterministic-verifier.ts`](src/lib/tutoring/deterministic-verifier.ts), [`src/lib/ai/prompts.ts`](src/lib/ai/prompts.ts)).
2. **Stage-Aware Output Disclosure Policy:** Blocks spoilers per intervention tier—`REDIRECT` and `NEUTRAL_CLARIFICATION` block any algorithmic clues (`mid`, `floor`, `half`, `23`, `38`, `0..8`), while `HINT_1` blocks iteration-2 values and final convergence reveals ([`src/lib/tutoring/disclosure-policy.ts`](src/lib/tutoring/disclosure-policy.ts)).
3. **In-Flight Abort & Duplicate Protection:** Rapid duplicate submits are locked client-side and rejected (`409 Conflict`) server-side via revision locking; clicking **Reset Run** during an active AI call fires `AbortController.abort()` so late responses never corrupt a new run ([`src/components/TraceWiseApp.tsx`](src/components/TraceWiseApp.tsx), [`src/lib/tutoring/session-store.ts`](src/lib/tutoring/session-store.ts)).
4. **Isolated Browser Code Sandbox:** **Code Lab** runs user JavaScript inside an ephemeral `Blob` Web Worker with `fetch`, `XMLHttpRequest`, `WebSocket`, and `importScripts` disabled and a strict `350ms` infinite-loop timeout ([`src/components/StudioCodeLab.tsx`](src/components/StudioCodeLab.tsx)).

---

## Official Challenge Governance

| Rule | Exact Deterministic Enforcement |
|---|---|
| **Concept Scope** | Official Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`, 0-based indexing, `O(log n)` time, `O(1)` iterative space) |
| **Max Learner Turns** | Strictly `3` turns (`Turn 4` disabled in UI and rejected with `409 Conflict` on API) |
| **Max Progressive Hints** | `2` hints maximum (`1` hint maximum if Turn 1 triggered a neutral clarification) |
| **Neutral Clarification** | Allowed at most once on Turn 1 when evidence is vague and no misconception needs an immediate hint; **never** lowers the final label |
| **Understanding Labels** | Strictly **`Demonstrated Understanding`** (0 hints), **`Developing`** (1–2 hints), or **`Getting Started`** (`Show Solution` or Turn 3 exhausted) |
| **Next-Step Recommendation** | Strictly **one** single-line Concept Card or misconception-targeted recommendation ([`sanitizeSingleNextStep`](src/lib/tutoring/state-machine.ts)) |
| **Empty / Off-Topic / Injection** | Consumes `1` turn, `0` hints, brief neutral redirect (never reveals prompts/solutions; reveals solution on Turn 3 exhaustion) |
| **Show Solution** | Consumes current turn, unlocks canonical worked walkthrough & step player immediately, assigns `Getting Started`, ends run |
| **Start New Run** | Mints fresh encrypted session (`0/3` turns, `0/2` hints, cleared timeline/evidence/solution), aborts stale requests |

---

## Feature Suite Overview

| Route | Module | Key Capabilities |
|---|---|---|
| `/` | **Editorial Overview** | Hero `Interval Engine` with synchronized `O(log n)` vs `O(n)` curve, `LIVE`/`FALLBACK` telemetry, Architecture Gallery, 16-module catalog, 4-stage protocol |
| `/learn` | **Concept Explorer** | Official Binary Search Concept Card, expandable chapters, Dashboard reading progress tracker, interactive 0-based `Interval Notebook` |
| `/practice` | **Reasoning Studio** | Switch across `bs-canonical` + 15 DSA problems; **Free Text**, **EN/HI Voice Dictation**, **Trace Table**, **Web Worker Code Lab**, **SVG Scratchpad**, **Read Aloud**, **Confidence Reflection**, **Understanding Report** (`Reasoning Map`, `Repair History`, `Trace Replay`, `Session Timeline`) |
| `/visualizer` | **Visualizer & Pattern Lab** | Custom sorted Binary Search runner, 16-problem animated step player (`0.5x–2x`), `Time & Space Complexity Graphs`, `Visualization Cards Deck`, and `AlgoMonster Pattern Decision Flowchart` |
| `/problems` | **16-Problem DSA Sheet** | Filter by 9 patterns & difficulty, bookmark for revision, track completion locally |
| `/dashboard` | **Learning Dashboard** | Real-time anonymous cookie run summary, Concept Card reading meter, direct report resume |
| Global | **Ask TraceWise Guide** | Always-accessible minimal drawer (`Guide` button + floating launcher) with local intent matching, `"Try it"` tab deep-linking, and hard tutoring boundary guards |

---

## Verification & Test Results

All checks below were executed directly against the repository after the final code changes:

| Suite / Command | Scope Covered | Observed Result |
|---|---|---|
| `npm run typecheck` | Full strict TypeScript check (`tsc --noEmit`) | **0 errors** |
| `npm run lint` | Next.js / React / TypeScript ESLint rules (`eslint .`) | **0 errors, 0 warnings** |
| `npm test` (`vitest run`) | State machine (`80+` reachable paths), deterministic verifier, quote stripping, disclosure firewall, malformed JSON & false-praise guards, Feature Guide safety, all API scenarios | **6/6 files, 28/28 tests passed** |
| `npm run build` | Production Next.js build (`server-only` boundary enforcement) | **10/10 routes built cleanly** |
| `npm run test:e2e` | Chromium Playwright suite across `320px`–`1440px`, `/problems`, `/visualizer`, Code Lab, live Gemini Turn 1–2 repair, `Show Solution`, Cognitive Map, Trace Replay, Feature Guide isolation, HTTP security headers, `0` console errors | **12/12 specs passed (`24.1s`)** |
| `npm run eval:ai` | Live `gemini-3.5-flash-lite` unseen prompt, linear-search jury demo, partial trace, off-topic redirect | **4/4 live scenarios passed** |
| Bundle & Repo Hygiene | Static chunk grep for leaked keys/prompts + git tracked blob audit | **Clean client bundles · 18 commits · single branch `main`** |

---

## Vercel & Local Setup

### 1. Local Development

```bash
git clone https://github.com/CodeNova-Ayush/TraceWise---AI-Tutor.git
cd TraceWise---AI-Tutor
npm install
cp .env.example .env.local
```

Add your server-side credentials to `.env.local` (never expose API keys via `NEXT_PUBLIC_*`):

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

# Strongly recommended in multi-instance production for shared cookie decryption:
TRACEWISE_SESSION_SECRET=your_64_char_random_hex_secret

# Optional multi-provider backups:
MISTRAL_API_KEY=
MISTRAL_MODEL=mistral-small-latest
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-2.5-flash
```

Start the development server:

```bash
npm run dev
```

### 2. Deploy on Vercel

1. Import **`CodeNova-Ayush/TraceWise---AI-Tutor`** (`main` branch, `Next.js` preset, Node `20.x`/`22.x`).
2. Add `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, and `TRACEWISE_SESSION_SECRET` (`openssl rand -hex 32`) under **Project Settings → Environment Variables**.
3. Deploy and verify `GET /api/health` returns `{ "ok": true, "providerConfigured": true, "primaryProvider": "gemini" }`.

---

## Requirement Traceability Matrix

| Requirement | Implemented Feature | Source File(s) | Verification | Status |
|---|---|---|---|---|
| **Official Concept Card Scope** | Binary Search (`[3..56]`, target `31`, 0-based `O(log n)` / `O(1)`) | [concept-card.public.ts](src/lib/tutoring/concept-card.public.ts), [prompts.ts](src/lib/ai/prompts.ts) | [verifier-and-disclosure.test.ts](tests/unit/verifier-and-disclosure.test.ts) | Verified |
| **Max 3 Turns & 2 Progressive Hints** | Deterministic state machine caps turns (`3`), hints (`2`), and Turn-1 clarifications (`1`) | [state-machine.ts](src/lib/tutoring/state-machine.ts) | [state-machine.test.ts](tests/unit/state-machine.test.ts), [api-routes.test.ts](tests/integration/api-routes.test.ts) | Verified |
| **Clarification Caps Hints to 1** | Neutral Turn-1 clarification sets `maxHints = 1` without lowering label | [state-machine.ts](src/lib/tutoring/state-machine.ts) | [api-routes.test.ts](tests/integration/api-routes.test.ts) | Verified |
| **Reasoning vs. Final Answer** | Catches linear scan, wrong formula, wrong direction, off-by-one, and count errors even when final index is `5` | [deterministic-verifier.ts](src/lib/tutoring/deterministic-verifier.ts), [provider.ts](src/lib/ai/provider.ts) | [adversarial-and-fallback.test.ts](tests/unit/adversarial-and-fallback.test.ts), [api-routes.test.ts](tests/integration/api-routes.test.ts) | Verified |
| **Disclosure & Prompt Injection** | Pre-classifier, `<UNTRUSTED_LEARNER_MESSAGE>`, stage-aware regex policy + bounded retry | [disclosure-policy.ts](src/lib/tutoring/disclosure-policy.ts), [provider.ts](src/lib/ai/provider.ts) | [verifier-and-disclosure.test.ts](tests/unit/verifier-and-disclosure.test.ts), [api-routes.test.ts](tests/integration/api-routes.test.ts) | Verified |
| **Feature Guide Isolation** | Standalone product guide drawer with deep-linked `"Try it"` tabs and `0` turn spend | [FeatureGuideBot.tsx](src/components/FeatureGuideBot.tsx), [feature-guide.ts](src/lib/guide/feature-guide.ts) | [feature-guide.test.ts](tests/unit/feature-guide.test.ts), [tracewise.spec.ts](tests/e2e/tracewise.spec.ts) | Verified |
| **Session Reset & Concurrency Guard** | `AES-256-GCM` sealed token, `withRunLock`, and `AbortController` reset on in-flight turns | [session-store.ts](src/lib/tutoring/session-store.ts), [TraceWiseApp.tsx](src/components/TraceWiseApp.tsx) | [verifier-and-disclosure.test.ts](tests/unit/verifier-and-disclosure.test.ts), [api-routes.test.ts](tests/integration/api-routes.test.ts) | Verified |
| **Understanding Report & 1 Next Step** | Exact labels, 11-skill Cognitive Reasoning Map, Before/After Repair History, Trace Replay, 1 next step | [UnderstandingReceipt.tsx](src/components/UnderstandingReceipt.tsx), [ReasoningMap.tsx](src/components/report/ReasoningMap.tsx) | [tracewise.spec.ts](tests/e2e/tracewise.spec.ts) | Verified |

---

## Security, Privacy & Known Limitations

- **HTTP Security Headers:** Configured in [next.config.ts](next.config.ts) (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`).
- **Privacy First:** Zero user accounts, zero passwords, zero third-party analytics trackers.
- **Documented Limitations:**
  - `RUN_GUARDS` in [`src/lib/tutoring/session-store.ts`](src/lib/tutoring/session-store.ts) uses an in-process revision mutex; horizontal multi-instance scaling should add a shared store (e.g., Redis) alongside `TRACEWISE_SESSION_SECRET`.
  - Code Lab executes JavaScript safely in client Web Workers; Python and C++ are provided as synchronized reference implementations.
  - Web Speech dictation/read-aloud relies on browser Speech APIs and degrades smoothly to typed/table reasoning when unavailable.

---

<div align="center">

Built with precision by **Ayush Mishra** • [Live Demo](https://tracewise20.vercel.app) • [Architecture Docs](docs/ARCHITECTURE.md) • [AI Prompt Design](docs/AI_PROMPT_DESIGN.md)

</div>
