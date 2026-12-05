"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Terminal } from "lucide-react";
import { DSA_PROBLEM_CATALOG } from "@/lib/dsa/problems.public";
import { SiteHeader } from "./SiteHeader";

const plates = [
  {
    title: "01 // Full Interval",
    caption: "Every zero-based index starts inside the search window [low..high].",
    cells: 16,
    ops: 1,
    linearOps: 8,
    remainingPct: "100%",
    curveX: 332,
    curveY: 160,
  },
  {
    title: "02 // Midpoint Halving",
    caption: "Compare target against array[mid] to eliminate half the sorted range.",
    cells: 8,
    ops: 2,
    linearOps: 12,
    remainingPct: "50%",
    curveX: 405,
    curveY: 132,
  },
  {
    title: "03 // Convergence",
    caption: "Update low = mid + 1 or high = mid - 1 until target matches or window closes.",
    cells: 4,
    ops: 3,
    linearOps: 16,
    remainingPct: "25%",
    curveX: 486,
    curveY: 118,
  },
];

const FLAGSHIP_MODULES = [
  { code: "MOD-01", title: "16 DSA Problems Sheet", desc: "9 algorithmic patterns with difficulty filters, revision bookmarks, and mastery tracking.", href: "/problems" },
  { code: "MOD-02", title: "Reasoning Studio", desc: "Explain step-by-step via Free Text, Voice Dictation, Trace Table, or SVG Scratchpad.", href: "/practice" },
  { code: "MOD-03", title: "Sandboxed Code Lab", desc: "Run JavaScript implementations in an isolated browser Web Worker against test cases.", href: "/practice?tab=code" },
  { code: "MOD-04", title: "Algorithm Visualizer", desc: "VisuAlgo-style animated pointers, live variable watch, and synchronized pseudocode trace.", href: "/visualizer" },
  { code: "MOD-05", title: "Pattern Flowchart", desc: "Interactive AlgoMonster decision tree mapping input constraints to templates & problems.", href: "/visualizer#flowchart" },
  { code: "MOD-06", title: "Cognitive Reasoning Map", desc: "11-skill dependency mind map driven by real AI evidence and verbatim quotes.", href: "/practice" },
  { code: "MOD-07", title: "Misconception Repair", desc: "Detects linear scans, off-by-one bounds, and tracks Before/After reasoning repair.", href: "/practice" },
  { code: "MOD-08", title: "AI Reasoning Mirror", desc: "Reconstructs natural-language attempts into step-by-step Trace Replay vs worked trace.", href: "/practice" },
  { code: "MOD-09", title: "Concept Reel & Explorer", desc: "Expandable official Concept Card notes paired with interactive interval & frame motion.", href: "/learn" },
  { code: "MOD-10", title: "Learning Dashboard", desc: "Anonymous session telemetry, reading progress, and Understanding Report continuity.", href: "/dashboard" },
];

const STAGES = [
  { stage: "STAGE 01", title: "Attempt & Confidence Capture", detail: "Draft your reasoning in prose, Voice, Trace Table, Scratchpad, or Sandboxed Code without premature spoiler hints." },
  { stage: "STAGE 02", title: "Socratic Misconception Diagnosis", detail: "Live AI separates correct final answers from flawed reasoning (e.g., linear scan vs midpoint halving) and delivers progressive hints (max 2)." },
  { stage: "STAGE 03", title: "Reasoning Repair & Mirror", detail: "Fix only the broken assumption across up to 3 turns; TraceWise extracts verified step quotes without altering your math." },
  { stage: "STAGE 04", title: "Intelligence Report & Replay", detail: "Inspect the 11-node Cognitive Reasoning Map, confidence reflection, side-by-side Trace Replay, and one next step." },
];

function RangePlate() {
  const [step, setStep] = useState(0);
  const plate = plates[step];
  return (
    <figure className="range-plate">
      <div className="plate-heading">
        <Terminal size={16} aria-hidden="true" />
        <span>TRACEWISE // INTERVAL ENGINE</span>
        <span>O(log n)</span>
      </div>
      <svg
        className="range-art"
        role="img"
        aria-label={plate.title + ", " + plate.cells + " active positions and O(log n) vs O(n) complexity graph"}
        viewBox="0 0 540 245"
      >
        <defs>
          <pattern id="field-dots" width="15" height="15" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.85" fill="#7d8491" opacity=".45" />
          </pattern>
        </defs>
        <rect width="540" height="245" fill="url(#field-dots)" />

        {/* Left: Halving Array Levels */}
        {[0, 1, 2].map((level) => {
          const count = 16 >> level;
          const left = [24, 152, 212][level];
          const y = [32, 92, 152][level];
          const active = level === step;
          return (
            <g key={level} opacity={level <= step ? 1 : 0.35}>
              {level > 0 && (
                <path
                  d={`M${left + 4} ${y - 42} v18 q0 4 4 4 h${count * 7 - 8} q4 0 4 4 v6`}
                  fill="none"
                  stroke={active ? "#ff7a45" : "#6b7485"}
                  strokeDasharray="3 3"
                />
              )}
              {Array.from({ length: count }, (_, i) => (
                <rect
                  key={i}
                  x={left + i * 16}
                  y={y}
                  width="12"
                  height="18"
                  rx="2"
                  fill={active ? "#ff7a45" : "#1d232c"}
                  stroke={active ? "#ffb18f" : "#5a6270"}
                />
              ))}
            </g>
          );
        })}

        {/* Right Panel: Live Synchronized Time vs Space Complexity Graph */}
        <rect x="304" y="20" width="214" height="176" rx="4" fill="#161b23" stroke="#2d3542" strokeWidth="1.2" />
        <text x="316" y="38" fill="#c7c1ae" fontFamily="monospace" fontSize="9" fontWeight="700">
          COMPLEXITY // O(LOG N) vs O(N)
        </text>
        <line x1="326" y1="54" x2="326" y2="164" stroke="#485364" strokeWidth="1.2" />
        <line x1="326" y1="164" x2="504" y2="164" stroke="#485364" strokeWidth="1.2" />
        {/* Linear baseline curve O(n) */}
        <line x1="326" y1="162" x2="498" y2="62" stroke="#6b7485" strokeWidth="1.5" strokeDasharray="3 3" />
        <text x="466" y="64" fill="#9ca3af" fontFamily="monospace" fontSize="8">O(n)</text>
        {/* Logarithmic Binary Search curve O(log n) */}
        <path d="M326 162 C 360 132, 420 120, 498 114" fill="none" stroke="#ff7a45" strokeWidth="2.5" />
        <text x="452" y="106" fill="#ff7a45" fontFamily="monospace" fontSize="8" fontWeight="700">O(log n)</text>
        {/* Active step crosshair */}
        <line x1={plate.curveX} y1="54" x2={plate.curveX} y2="164" stroke="#ff7a45" strokeWidth="1" strokeDasharray="2 2" opacity="0.65" />
        <circle cx={plate.curveX} cy={plate.curveY} r="4.5" fill="#ff7a45" stroke="#f5eed8" strokeWidth="1.5" />
        <text x="316" y="184" fill="#f5eed8" fontFamily="monospace" fontSize="8.5">
          CHECKS: {plate.ops} · LINEAR: {plate.linearOps} · SPAN: {plate.remainingPct}
        </text>

        {/* Bottom Telemetry Strip: Space O(1) vs Range Shrinking */}
        <rect x="24" y="206" width="494" height="26" rx="3" fill="#161b23" stroke="#2d3542" />
        <text x="36" y="223" fill="#c7c1ae" fontFamily="monospace" fontSize="9">
          SPACE: O(1) POINTERS ONLY
        </text>
        <text x="272" y="223" fill="#34d399" fontFamily="monospace" fontSize="9" fontWeight="700">
          WINDOW: {plate.cells} CELLS ({plate.remainingPct})
        </text>
      </svg>
      <figcaption aria-live="polite">
        <div>
          <span className="plate-count">FRAME 0{step + 1} / 03</span>
          <h2>{plate.title}</h2>
          <p>{plate.caption}</p>
        </div>
        <div className="plate-controls">
          <button type="button" aria-label="Previous figure" disabled={!step} onClick={() => setStep(step - 1)}>
            <ChevronLeft />
          </button>
          <button type="button" aria-label="Next figure" disabled={step === plates.length - 1} onClick={() => setStep(step + 1)}>
            <ChevronRight />
          </button>
        </div>
      </figcaption>
    </figure>
  );
}

export function LandingExperience({
  primaryProvider = "gemini",
}: {
  primaryProvider?: "gemini" | "mistral" | "openrouter" | "fallback";
}) {
  const providerLabel =
    primaryProvider === "gemini"
      ? "LIVE · GEMINI-3.5-FLASH-LITE // 16 DSA MODULES READY"
      : primaryProvider === "mistral"
        ? "LIVE · MISTRAL AI // 16 DSA MODULES READY"
        : primaryProvider === "openrouter"
          ? "LIVE · OPENROUTER AI // 16 DSA MODULES READY"
          : "FALLBACK · CONCEPT-CARD ENGINE // 16 DSA MODULES READY";

  const tickerItems = [
    "TEACH THE REASONING NOT THE ANSWER",
    "16 CURATED DSA PROBLEMS",
    "COGNITIVE REASONING MAP",
    "SANDBOX CODE LAB",
    "SYNCHRONIZED VISUALIZER",
    "PATTERN FLOWCHART",
    "TRACE REPLAY",
  ];

  return (
    <>
      <SiteHeader />
      <main id="main-workspace" className="field-page">
        <section className="field-hero">
          <div>
            <span className="rt-kicker">[SYS // TRACEWISE v2.4] · ZERO LOGIN REQUIRED</span>
            <h1>
              Trace your<br />
              <em>thinking.</em>
            </h1>
            <p>
              Diagnose reasoning gaps instead of grading lucky answers. Master Binary Search and 15+ core DSA patterns through Socratic hints, interactive visualizers, pattern flowcharts, coding sandboxes, and cognitive maps.
            </p>
            <div className="field-actions">
              <Link className="field-cta" href="/practice">
                Open Reasoning Studio <ArrowRight size={17} />
              </Link>
              <Link href="/problems">Browse 16 DSA Sheet</Link>
              <Link href="/learn">Read the Concept Card</Link>
            </div>
            <p className="demo-disclosure">
              <span /> {providerLabel}
            </p>
          </div>
          <RangePlate />
        </section>

        {/* Retro-Terminal Horizontal Marquee */}
        <div className="rt-marquee" aria-label="TraceWise platform principles">
          <div className="rt-marquee-track">
            {tickerItems.map((item) => (
              <span key={item}>◆ {item}</span>
            ))}
            {tickerItems.map((item) => (
              <span key={`dup-${item}`} aria-hidden="true">◆ {item}</span>
            ))}
          </div>
        </div>

        {/* Section 00: 3 Visual Product Previews */}
        <section className="rt-section" aria-labelledby="gallery-heading">
          <div className="rt-section-head">
            <div>
              <span className="rt-kicker">[00 // SYSTEM GALLERY]</span>
              <h2 id="gallery-heading">Interactive Reasoning Architecture</h2>
            </div>
            <Link href="/practice" className="font-mono-data text-xs font-bold uppercase underline underline-offset-4" style={{ color: "var(--accent-primary)" }}>
              Try Interactive Studio →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                src: "/images/tracewise-reasoning-map.svg",
                alt: "TraceWise 11-skill Cognitive Reasoning Map dependency schematic",
                tag: "FIG 01 // COGNITIVE MAP",
                title: "11-Skill Evidence & Repair Graph",
                href: "/practice",
              },
              {
                src: "/images/tracewise-halving-lab.svg",
                alt: "TraceWise Time and Space Complexity Growth Curves and Binary Search Halving Visualization",
                tag: "FIG 02 // COMPLEXITY CURVES",
                title: "Time/Space Scaling & Halving Trace",
                href: "/visualizer",
              },
              {
                src: "/images/tracewise-sandbox-studio.svg",
                alt: "TraceWise Isolated Web Worker Code Lab, Trace Matrix, and Scratchpad Workspace",
                tag: "FIG 03 // SANDBOX STUDIO",
                title: "Code Lab, Trace Matrix & Scratchpad",
                href: "/problems",
              },
            ].map((fig) => (
              <Link key={fig.tag} href={fig.href} className="surface-panel block overflow-hidden rounded transition-colors hover:opacity-95">
                <Image
                  src={fig.src}
                  alt={fig.alt}
                  width={640}
                  height={420}
                  unoptimized
                  className="aspect-[16/10] w-full border-b object-cover"
                  style={{ borderColor: "var(--border-strong)" }}
                />
                <div className="p-3.5">
                  <span className="font-mono-data text-xs font-bold" style={{ color: "var(--accent-primary)" }}>
                    {fig.tag}
                  </span>
                  <h3 className="mt-1 text-sm font-bold" style={{ color: "var(--fg-primary)" }}>
                    {fig.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Section 01: 10 Flagship Capabilities */}
        <section className="rt-section" aria-labelledby="flagship-heading">
          <div className="rt-section-head">
            <div>
              <span className="rt-kicker">[01 // FLAGSHIP ARCHITECTURE]</span>
              <h2 id="flagship-heading">Ten Integrated Learning Modules</h2>
            </div>
            <Link href="/visualizer" className="font-mono-data text-xs font-bold uppercase underline underline-offset-4" style={{ color: "var(--accent-primary)" }}>
              Launch Visualizer Lab →
            </Link>
          </div>

          <div className="rt-module-grid">
            {FLAGSHIP_MODULES.map((mod) => (
              <Link key={mod.code} href={mod.href} className="rt-card">
                <div>
                  <span className="rt-card-num">{mod.code}</span>
                  <h3 className="mt-1">{mod.title}</h3>
                  <p className="mt-1.5">{mod.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono-data text-xs font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                  Open Module <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Section 02: Expandable Timeline Learning Stages */}
        <section className="rt-section" aria-labelledby="stages-heading">
          <span className="rt-kicker">[02 // SOCRATIC PIPELINE]</span>
          <div className="rt-section-head">
            <h2 id="stages-heading">Four-Stage Reasoning Protocol</h2>
            <span className="font-mono-data text-xs" style={{ color: "var(--fg-secondary)" }}>
              MAX_TURNS=3 · MAX_HINTS=2 · CLARIFICATION=1
            </span>
          </div>
          <div className="divide-y border-y" style={{ borderColor: "var(--border-strong)" }}>
            {STAGES.map((item, idx) => (
              <details key={item.stage} open={idx === 0} className="py-3" style={{ borderColor: "var(--border-subtle)" }}>
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-1 font-mono-data text-sm font-bold uppercase">
                  <span>
                    <span style={{ color: "var(--accent-primary)" }}>{item.stage}</span> · {item.title}
                  </span>
                  <span className="text-xs" style={{ color: "var(--fg-secondary)" }}>[EXPAND]</span>
                </summary>
                <p className="pt-2 pb-1 text-sm leading-relaxed" style={{ color: "var(--fg-secondary)", maxWidth: "70ch" }}>
                  {item.detail}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Section 03: Quick-Launch Curriculum Preview */}
        <section className="rt-section" aria-labelledby="catalog-preview-heading">
          <div className="rt-section-head">
            <div>
              <span className="rt-kicker">[03 // DSA CURRICULUM INDEX]</span>
              <h2 id="catalog-preview-heading">16 Ready-to-Practice Problems</h2>
            </div>
            <Link href="/problems" className="font-mono-data text-xs font-bold uppercase underline underline-offset-4" style={{ color: "var(--accent-primary)" }}>
              Filter All 16 Problems →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DSA_PROBLEM_CATALOG.slice(0, 8).map((prob) => (
              <Link key={prob.id} href={`/practice?problem=${prob.id}`} className="rt-card">
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono-data text-xs">
                    <span style={{ color: "var(--accent-primary)" }}>#{String(prob.order).padStart(2, "0")}</span>
                    <span style={{ color: "var(--fg-secondary)" }}>{prob.difficulty}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold">{prob.title}</h3>
                  <p className="mt-1 font-mono-data text-xs" style={{ color: "var(--fg-secondary)" }}>
                    {prob.pattern} · {prob.timeComplexity}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
