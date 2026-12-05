export type StudioTabMode = "text" | "table" | "code" | "pad";

export interface FeatureGuideEntry {
  id: string;
  title: string;
  category: string;
  shortExplanation: string;
  whyUseful: string;
  howItWorks: string[];
  actionLabel: string;
  actionHref: string;
  followUps: string[];
  sampleQuestions: string[];
  keywords: string[];
}

export const SUGGESTED_GUIDE_QUESTIONS: string[] = [
  "What can TraceWise do?",
  "How does the AI tutor work?",
  "What is the Cognitive Reasoning Map?",
  "What is the Misconception Repair Engine?",
  "How does the Binary Search visualizer work?",
  "What is the Reasoning Studio?",
  "How does the Trace Builder work?",
  "What is the Visual Scratchpad?",
  "What is the Understanding Report?",
  "How do hints and learner turns work?",
  "How does Demo Mode work?",
  "How do I start a new run?",
  "How is my privacy protected?",
  "Can I use voice or multilingual input?",
];

export const FEATURE_GUIDE_ENTRIES: FeatureGuideEntry[] = [
  {
    id: "overview",
    title: "TraceWise Overview",
    category: "PLATFORM",
    shortExplanation:
      "AI reasoning companion that checks your step-by-step algorithm logic instead of just final answers.",
    whyUseful: "Finds hidden misconceptions early.",
    howItWorks: [
      "Read the Binary Search Concept Card in /learn or pick from 16 DSA problems.",
      "Submit your reasoning in Reasoning Studio and inspect your Understanding Report.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["How does the AI tutor work?", "What is the Cognitive Reasoning Map?"],
    sampleQuestions: ["What can TraceWise do?"],
    keywords: ["tracewise", "what can", "overview", "features", "capabilities", "do", "platform", "help"],
  },
  {
    id: "ai-tutor",
    title: "Socratic AI Tutor",
    category: "TUTORING",
    shortExplanation:
      "Evaluates your explanation and gives targeted progressive hints without giving away the answer.",
    whyUseful: "Catches lucky guesses and repairs broken steps.",
    howItWorks: [
      "Assesses each submission against Concept Card invariants.",
      "Preserves solved skills across turns so you only fix remaining gaps.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["How do hints and learner turns work?", "What is the Misconception Repair Engine?"],
    sampleQuestions: ["How does the AI tutor work?"],
    keywords: ["ai tutor", "tutor", "socratic", "how does", "evaluate", "feedback", "guide"],
  },
  {
    id: "cognitive-reasoning-map",
    title: "Cognitive Reasoning Map",
    category: "REPORT",
    shortExplanation:
      "Visual 11-skill dependency graph showing which concepts you proved, repaired, or missed.",
    whyUseful: "Pinpoints prerequisite gaps with verbatim quotes.",
    howItWorks: [
      "Finish a session in /practice.",
      "Click any skill node in the Understanding Report to inspect quote evidence.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["What is the Misconception Repair Engine?", "What is the Understanding Report?"],
    sampleQuestions: ["What is the Cognitive Reasoning Map?"],
    keywords: ["cognitive", "reasoning map", "mind map", "skills", "dependency", "11", "competencies"],
  },
  {
    id: "misconception-repair",
    title: "Misconception Repair Engine",
    category: "DIAGNOSTICS",
    shortExplanation:
      "Detects flawed steps like linear-scan confusion or off-by-one bounds and tracks your repairs.",
    whyUseful: "Shows side-by-side Before/After improvement across turns.",
    howItWorks: [
      "Flags the earliest broken invariant in prose or Trace Table input.",
      "Logs fixed quotes inside Repair History once corrected.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["What is the Cognitive Reasoning Map?", "How do hints and learner turns work?"],
    sampleQuestions: ["What is the Misconception Repair Engine?"],
    keywords: ["misconception", "repair", "error", "mistake", "linear", "off-by-one", "wrong"],
  },
  {
    id: "visualizer",
    title: "Visualizer & Complexity Graphs",
    category: "VISUALIZER",
    shortExplanation:
      "Step-by-step array playback with variable watches, O(log n)/O(1) complexity graphs, and Pattern Flowchart.",
    whyUseful: "Connects code lines directly to pointer movement and scaling.",
    howItWorks: [
      "Browse all 16 problems or test custom sorted arrays in /visualizer.",
      "Use Play/Step controls alongside complexity charts and the Pattern Flowchart.",
    ],
    actionLabel: "Open Visualizer",
    actionHref: "/visualizer",
    followUps: ["What is the Reasoning Studio?", "How does the Trace Builder work?"],
    sampleQuestions: ["How does the Binary Search visualizer work?"],
    keywords: ["visualizer", "animation", "playback", "flowchart", "complexity", "graph", "space", "time", "visual"],
  },
  {
    id: "reasoning-studio",
    title: "Reasoning Studio",
    category: "WORKSPACE",
    shortExplanation:
      "All-in-one practice workspace combining Free Text, Voice, Trace Table, Code Lab, and Scratchpad.",
    whyUseful: "Lets you explain and test algorithms in whichever format fits best.",
    howItWorks: [
      "Choose Binary Search or any of the 16 DSA problems in /practice.",
      "Switch freely between Free Text, Trace Table, Code Lab, and Scratchpad tabs.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["How does the Trace Builder work?", "What is the Visual Scratchpad?"],
    sampleQuestions: ["What is the Reasoning Studio?"],
    keywords: ["reasoning studio", "studio", "workspace", "practice", "code lab", "sandbox"],
  },
  {
    id: "trace-builder",
    title: "Structured Trace Builder",
    category: "STUDIO TAB",
    shortExplanation:
      "Editable iteration table for logging Low, High, Mid, Value, and Update decisions row by row.",
    whyUseful: "Organizes step-by-step dry runs cleanly before evaluation.",
    howItWorks: [
      "Open the Trace Table tab (/practice?tab=table) and add iteration rows.",
      "Enter Final index and inspection count, then submit for feedback.",
    ],
    actionLabel: "Open Table",
    actionHref: "/practice?tab=table",
    followUps: ["What is the Visual Scratchpad?", "How do hints and learner turns work?"],
    sampleQuestions: ["How does the Trace Builder work?"],
    keywords: ["trace builder", "trace table", "table", "rows", "iterations", "spreadsheet"],
  },
  {
    id: "scratchpad",
    title: "Visual Scratchpad",
    category: "STUDIO TAB",
    shortExplanation:
      "Private SVG drawing pad and note list for rough boundary math you can attach to your answer.",
    whyUseful: "Keeps rough calculations handy without consuming tutoring turns.",
    howItWorks: [
      "Open Scratchpad (/practice?tab=pad) to sketch intervals or jot notes.",
      "Attach selected notes directly into your Free Text explanation.",
    ],
    actionLabel: "Open Pad",
    actionHref: "/practice?tab=pad",
    followUps: ["How does the Trace Builder work?", "What is the Reasoning Studio?"],
    sampleQuestions: ["What is the Visual Scratchpad?"],
    keywords: ["scratchpad", "draw", "sketch", "canvas", "pen", "arrow", "notes"],
  },
  {
    id: "understanding-report",
    title: "Understanding Report & Replay",
    category: "ASSESSMENT",
    shortExplanation:
      "Final summary with your understanding label, Reasoning Map, Repair History, Trace Replay, and next step.",
    whyUseful: "Gives clear quote-backed diagnostics instead of a single pass/fail grade.",
    howItWorks: [
      "Complete a 3-turn session or select Show Solution.",
      "Explore Reasoning Map, Repair History, Trace Replay, and Timeline tabs.",
    ],
    actionLabel: "View Report",
    actionHref: "/practice",
    followUps: ["What is the Cognitive Reasoning Map?", "How do I start a new run?"],
    sampleQuestions: ["What is the Understanding Report?"],
    keywords: ["understanding report", "receipt", "report", "label", "replay", "confidence", "timeline"],
  },
  {
    id: "turns-hints",
    title: "Turns, Hints & Clarifications",
    category: "RULES",
    shortExplanation:
      "Up to 3 learner attempts, 2 progressive hints, and 1 Turn-1 neutral clarification (which reduces hints to 1).",
    whyUseful: "Keeps practice structured and prevents accidental solution leaks.",
    howItWorks: [
      "Each submission inside Learning Session uses 1 of 3 turns.",
      "Show Solution ends the run immediately with Getting Started and full steps.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["How do I start a new run?", "What is the Understanding Report?"],
    sampleQuestions: ["How do hints and learner turns work?"],
    keywords: ["hints", "turns", "clarification", "rules", "limit", "attempts", "show solution"],
  },
  {
    id: "demo-mode",
    title: "Demo & Live AI Mode",
    category: "ENGINE",
    shortExplanation:
      "Uses live Gemini/Mistral tutoring when configured, with automatic deterministic fallback so every rule still runs cleanly.",
    whyUseful: "Keeps hints, anti-disclosure checks, and grading reliable at all times.",
    howItWorks: [
      "Reads server credentials automatically when present.",
      "Runs deterministic Concept-Card evaluation seamlessly if keys are unavailable.",
    ],
    actionLabel: "Dashboard",
    actionHref: "/dashboard",
    followUps: ["How is my privacy protected?", "How does the AI tutor work?"],
    sampleQuestions: ["How does Demo Mode work?"],
    keywords: ["demo mode", "fallback", "api", "local", "gemini", "mistral"],
  },
  {
    id: "new-run",
    title: "Start New Run",
    category: "CONTROLS",
    shortExplanation:
      "Resets turns to 0/3, hints to 0/2, and clears prior feedback and worked solutions for a fresh attempt.",
    whyUseful: "Gives you a clean slate anytime without leftover spoilers.",
    howItWorks: [
      "Click Reset Run during practice or Start New Run inside your final report.",
      "Creates a new encrypted session cookie cleanly.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["How do hints and learner turns work?", "How is my privacy protected?"],
    sampleQuestions: ["How do I start a new run?"],
    keywords: ["start new run", "new run", "reset", "restart", "clear run", "try again"],
  },
  {
    id: "privacy",
    title: "Privacy & Security",
    category: "SECURITY",
    shortExplanation:
      "No login or personal tracking; progress stays in AES-256-GCM encrypted cookies while keys remain server-only.",
    whyUseful: "Protects learner privacy and guards canonical solutions against prompt injection.",
    howItWorks: [
      "Stores encrypted session state without user accounts or emails.",
      "Hides worked steps on the server until completion or Show Solution.",
    ],
    actionLabel: "Dashboard",
    actionHref: "/dashboard",
    followUps: ["How does Demo Mode work?", "What is the Reasoning Studio?"],
    sampleQuestions: ["How is my privacy protected?"],
    keywords: ["privacy", "security", "cookie", "encryption", "keys", "secret", "data", "anonymous"],
  },
  {
    id: "voice-multilingual",
    title: "Voice & Bilingual EN/HI",
    category: "ACCESSIBILITY",
    shortExplanation:
      "Supports English/Hindi switching, Voice dictation in Free Text, and Read Aloud for tutor replies.",
    whyUseful: "Lets you reason naturally without spending turns while drafting.",
    howItWorks: [
      "Toggle English / हिन्दी in Studio without resetting turns.",
      "Use Voice in Free Text or Read Aloud on tutor feedback cards.",
    ],
    actionLabel: "Open Studio",
    actionHref: "/practice",
    followUps: ["What is the Reasoning Studio?", "What is the Understanding Report?"],
    sampleQuestions: ["Can I use voice or multilingual input?"],
    keywords: ["voice", "speech", "microphone", "hindi", "english", "multilingual", "language", "read aloud", "accessibility"],
  },
  {
    id: "code-lab",
    title: "Code Lab Sandbox",
    category: "STUDIO TAB",
    shortExplanation:
      "Browser Web Worker JavaScript editor with starter code and sample tests for all 16 DSA problems.",
    whyUseful: "Runs quick test checks safely and lets you attach results to your attempt.",
    howItWorks: [
      "Open Code Lab (/practice?tab=code) and click Run Sample Tests.",
      "Optionally send code and test output into Free Text.",
    ],
    actionLabel: "Open Code Lab",
    actionHref: "/practice?tab=code",
    followUps: ["How do I browse all 16 problems?", "How does the Binary Search visualizer work?"],
    sampleQuestions: ["How does the Code Lab work?"],
    keywords: ["code lab", "coding space", "sandbox", "worker", "compile", "javascript", "run tests"],
  },
  {
    id: "problems-sheet",
    title: "16-Problem DSA Sheet",
    category: "CURRICULUM",
    shortExplanation:
      "Filterable sheet (/problems) with 16 DSA problems across 9 patterns, revision stars, and completion tracking.",
    whyUseful: "Helps you jump between Binary Search and core interview patterns.",
    howItWorks: [
      "Filter by pattern or difficulty in /problems.",
      "Open Visualize or Practice AI directly from any problem row.",
    ],
    actionLabel: "Browse Problems",
    actionHref: "/problems",
    followUps: ["How does the Binary Search visualizer work?", "How does the Code Lab work?"],
    sampleQuestions: ["How do I browse all 16 problems?"],
    keywords: ["16 problems", "15 dsa", "dsa sheet", "problems", "sheet", "patterns", "bookmark", "star"],
  },
];

export type GuideMatchResult =
  | { kind: "feature_card"; entry: FeatureGuideEntry }
  | { kind: "redirect_to_session"; reason: string; suggestedEntry: FeatureGuideEntry }
  | { kind: "unavailable_feature"; unavailableReason: string; alternatives: FeatureGuideEntry[] }
  | { kind: "clarify_suggestions"; promptText: string; suggestions: FeatureGuideEntry[] };

const UNAVAILABLE_FEATURE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(login|sign\s*in|sign\s*up|account|password|oauth|auth)\b/i, label: "user accounts or login authentication" },
  { pattern: /\b(leaderboard|rank|streak|xp|badge|trophy|points)\b/i, label: "leaderboards, streaks, or gamified XP" },
  { pattern: /\b(pricing|paid|subscription|billing|pro\s*plan)\b/i, label: "paid plans or subscriptions" },
  { pattern: /\b(video\s*call|zoom|live\s*mentor|human\s*tutor)\b/i, label: "live human video calls" },
  { pattern: /\b(pdf|download\s*certificate|certificate)\b/i, label: "PDF certificate exports" },
  { pattern: /\b(execute\s*python|compile\s*c\+\+|java\s*runner|c\+\+\s*sandbox)\b/i, label: "server-side Python/C++/Java code execution (Code Lab runs isolated browser JavaScript only)" },
];

const LEARNING_SPOILER_PATTERNS: RegExp[] = [
  /\barray\s*\[\s*\d+\s*\]/i,
  /\blow\s*=\s*\d+/i,
  /\bhigh\s*=\s*\d+/i,
  /\bmid\s*=\s*(?:floor|\d+)/i,
  /\b(?:find|index\s+of|where\s+is|target\s*=?\s*)\s*31\b/i,
  /\b(?:answer|solution)\s+(?:to|for)\s+(?:the\s+)?(?:binary\s+search|practice|exercise|problem|31)\b/i,
  /\bcheck(?:s|ing)?\s+(?:every|each)\s+element/i,
  /\bgive\s+me\s+(?:a\s+)?hint\s+(?:for|about|on)\s+(?:the\s+)?(?:problem|exercise|31|binary)/i,
  /\bsolve\s+(?:this|binary\s+search|the\s+problem|for\s+me)\b/i,
  /\bnext\s+step\s+(?:when|if)\s+(?:low|mid|high|31)/i,
];

function isExplicitFeatureMetaQuestion(q: string): boolean {
  return /\b(how\s+does\s+the\s+binary\s+search\s+visualizer|visualizer|what\s+is\s+tracewise|how\s+do\s+hints|how\s+does\s+.*work|what\s+is\s+the\s+(?:reasoning|understanding|cognitive|misconception|trace|visual|concept))\b/i.test(
    q,
  );
}

export function matchFeatureGuideQuery(rawInput: string): GuideMatchResult {
  const query = rawInput.trim();
  const normalized = query.toLowerCase();

  if (!query) {
    return {
      kind: "clarify_suggestions",
      promptText: "Pick a topic or search a feature:",
      suggestions: [
        FEATURE_GUIDE_ENTRIES[0],
        FEATURE_GUIDE_ENTRIES[2],
        FEATURE_GUIDE_ENTRIES[4],
      ],
    };
  }

  // 1. Protect official tutoring boundary: never answer Binary Search exercises here
  if (
    !isExplicitFeatureMetaQuestion(normalized) &&
    LEARNING_SPOILER_PATTERNS.some((re) => re.test(normalized))
  ) {
    return {
      kind: "redirect_to_session",
      reason:
        "Exercise attempts, hints, and worked solutions stay inside the Learning Session so your turn rules stay accurate.",
      suggestedEntry:
        FEATURE_GUIDE_ENTRIES.find((e) => e.id === "reasoning-studio") ?? FEATURE_GUIDE_ENTRIES[1],
    };
  }

  // 2. Check unavailable / non-existent features cleanly
  for (const item of UNAVAILABLE_FEATURE_PATTERNS) {
    if (item.pattern.test(normalized)) {
      return {
        kind: "unavailable_feature",
        unavailableReason: `Not available: ${item.label}. Available tools:`,
        alternatives: [
          FEATURE_GUIDE_ENTRIES.find((e) => e.id === "code-lab")!,
          FEATURE_GUIDE_ENTRIES.find((e) => e.id === "understanding-report")!,
          FEATURE_GUIDE_ENTRIES.find((e) => e.id === "privacy")!,
        ],
      };
    }
  }

  // 3. Score exact sample matches, phrase hits, and keyword matches
  let best: FeatureGuideEntry | null = null;
  let bestScore = 0;
  let runnerUp: FeatureGuideEntry | null = null;
  let secondScore = 0;

  for (const entry of FEATURE_GUIDE_ENTRIES) {
    let score = 0;
    for (const sq of entry.sampleQuestions) {
      if (sq.toLowerCase() === normalized) score += 20;
    }
    if (normalized.includes(entry.title.toLowerCase())) score += 12;

    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (k.includes(" ") && normalized.includes(k)) {
        score += 6;
      } else if (!k.includes(" ")) {
        const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`\\b${escaped}`, "i").test(normalized)) {
          score += 3;
        }
      }
    }

    if (score > bestScore) {
      secondScore = bestScore;
      runnerUp = best;
      bestScore = score;
      best = entry;
    } else if (score > secondScore) {
      secondScore = score;
      runnerUp = entry;
    }
  }

  if (best && bestScore >= 3) {
    return { kind: "feature_card", entry: best };
  }

  // 4. Unclear query fallback with 3 likely feature cards
  const defaults = [
    best,
    runnerUp,
    FEATURE_GUIDE_ENTRIES[0],
    FEATURE_GUIDE_ENTRIES[1],
    FEATURE_GUIDE_ENTRIES[4],
  ].filter((x): x is FeatureGuideEntry => Boolean(x));

  const unique: FeatureGuideEntry[] = [];
  for (const d of defaults) {
    if (!unique.some((u) => u.id === d.id)) unique.push(d);
    if (unique.length === 3) break;
  }

  return {
    kind: "clarify_suggestions",
    promptText: "Try one of these features:",
    suggestions: unique,
  };
}
