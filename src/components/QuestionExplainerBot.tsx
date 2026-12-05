"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Layers,
  Loader2,
  Pause,
  Play,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getComplexityProfile } from "@/lib/dsa/complexity-profiles";
import type { DsaProblemSpec } from "@/lib/dsa/problems.public";
import type { CanonicalSolutionPayload } from "@/types/tutoring";

interface QuestionExplainerBotProps {
  problem: DsaProblemSpec;
  solution: CanonicalSolutionPayload | null;
  activeStepIndex: number;
  onStepChange: (index: number) => void;
  defaultOpen?: boolean;
}

interface ChatTurn {
  id: number;
  role: "user" | "bot";
  title?: string;
  text: string;
}

function rankVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  let score = 0;
  if (lang.startsWith("en-us") || lang.startsWith("en-gb") || lang.startsWith("en-in")) score += 40;
  else if (lang.startsWith("en")) score += 25;
  if (v.localService) score += 20;
  if (/(natural|enhanced|premium|neural)/i.test(name)) score += 35;
  if (/(samantha|daniel|karen|ava|allison|alex|rishi|google us english|google uk english)/i.test(name)) {
    score += 30;
  }
  return score;
}

export function humanizeForSpeech(raw: string): string {
  return raw
    .replace(/O\(([^)]+)\)/g, (_, inner: string) => {
      const clean = inner
        .replace(/\^2/g, " squared")
        .replace(/\*/g, " times ")
        .replace(/·/g, " times ")
        .replace(/Sigma|Σ/g, "sigma");
      return `Big O of ${clean}`;
    })
    .replace(/(\w+)\[(\w+|\d+)\]/g, "$1 at $2")
    .replace(/<=/g, " is less than or equal to ")
    .replace(/>=/g, " is greater than or equal to ")
    .replace(/===/g, " equals ")
    .replace(/==/g, " equals ")
    .replace(/!=/g, " is not equal to ")
    .replace(/->/g, ", moving to ")
    .replace(/mid\s*\+\s*1/g, "mid plus 1")
    .replace(/mid\s*-\s*1/g, "mid minus 1")
    .replace(/floor\(\(([^)]+)\)\s*\/\s*2\)/gi, "floor of $1 divided by 2")
    .replace(/ceil\(([^)]+)\)/gi, "ceiling of $1")
    .replace(/\s*\.\.\s*/g, " through ")
    .replace(/\s*·\s*/g, ". ")
    .replace(/=/g, " equals ")
    .replace(/\s+/g, " ")
    .trim();
}

function answerQuestionFromContext(
  rawQuery: string,
  problem: DsaProblemSpec,
  solution: CanonicalSolutionPayload | null,
  activeStepIndex: number,
  onStepChange: (index: number) => void,
): { title: string; text: string } {
  const q = rawQuery.trim().toLowerCase();
  const profile = getComplexityProfile(problem);
  const visualSteps = solution?.visualSteps ?? [];

  const stepNumMatch = q.match(/\b(?:step|iteration|iter|stage)\s*(\d+)\b/i);
  if (stepNumMatch) {
    const reqNum = Number(stepNumMatch[1]);
    const idx = Math.max(0, Math.min(reqNum - 1, Math.max(0, visualSteps.length - 1)));
    const st = visualSteps[idx];
    if (st) {
      onStepChange(idx);
      return {
        title: `Step ${idx + 1} · ${st.title}`,
        text: `${st.decision} (Highlighted pseudocode line ${st.pseudocodeLine}.)`,
      };
    }
  }

  if (/\b(current\s+step|this\s+step|explain\s+step)\b/i.test(q) && visualSteps[activeStepIndex]) {
    const st = visualSteps[activeStepIndex];
    const vars = Object.entries(st.variables)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ");
    return {
      title: `Current Step ${activeStepIndex + 1} · ${st.title}`,
      text: `${st.decision}${vars ? ` Active state: ${vars}.` : ""}`,
    };
  }

  if (/\b(next\s+step)\b/i.test(q) && visualSteps.length > 0) {
    const nextIdx = Math.min(visualSteps.length - 1, activeStepIndex + 1);
    const st = visualSteps[nextIdx];
    onStepChange(nextIdx);
    return {
      title: `Step ${nextIdx + 1} · ${st.title}`,
      text: st.decision,
    };
  }

  if (/\b(setup|approach|start|initialize|initial|input|question)\b/i.test(q)) {
    return {
      title: "Problem Setup & Strategy",
      text: `Goal: ${problem.prompt} Input: ${problem.inputDisplay} (${problem.targetDisplay}). Strategy: ${problem.intuitionConcept} Key checks: ${problem.requiredChecklist.join("; ")}.`,
    };
  }

  if (/\b(time|space|complexity|big\s*o|graph|ops|memory|fast|faster|brute)\b/i.test(q)) {
    return {
      title: "Accurate Complexity Breakdown",
      text: `Time complexity is ${problem.timeComplexity} (~${profile.timeOpsAt(1024)} at N=1,024), improving over ${profile.naiveLabel} (${profile.naiveSampleOps} vs ${profile.optimalSampleOps} ops on this sample). Space complexity is ${problem.spaceComplexity} (${profile.spaceCategoryLabel}): ${profile.spaceExplanation}`,
    };
  }

  if (/\b(code|pseudo|line|syntax|implement)\b/i.test(q)) {
    return {
      title: "Algorithm Logic Flow",
      text: `Execution follows these core lines: ${problem.pseudocodeLines.join(" | ")}. Switch between TS, Python, and C++ tabs under the Visualizer to inspect full runnable code.`,
    };
  }

  if (/\b(mistake|pitfall|bug|wrong|edge|fail|avoid|why)\b/i.test(q)) {
    return {
      title: "Key Invariant & Common Mistakes",
      text: `Core invariant: ${problem.intuitionConcept} Make sure you verify: ${problem.requiredChecklist.join("; ")}. Watch carefully for off-by-one boundary updates or scanning linearly when the invariant skips work.`,
    };
  }

  if (/\b(walk|all\s*steps|summary|explain\s*everything|full)\b/i.test(q)) {
    const stepSummary =
      visualSteps.length > 0
        ? visualSteps.map((s, idx) => `Step ${idx + 1}: ${s.decision}`).join(" ")
        : solution?.explanation ?? problem.summary;
    return {
      title: `Complete Walkthrough · ${problem.title}`,
      text: `${problem.intuitionConcept} ${stepSummary} Complexity: Time ${problem.timeComplexity}, Space ${problem.spaceComplexity}.`,
    };
  }

  const st = visualSteps[activeStepIndex];
  return {
    title: st ? `Step ${activeStepIndex + 1} Context · ${problem.title}` : problem.title,
    text: st
      ? `${st.decision} Remember the invariant: ${problem.intuitionConcept} (Time ${problem.timeComplexity}, Space ${problem.spaceComplexity}.)`
      : `${problem.summary} ${problem.intuitionConcept}`,
  };
}

export function QuestionExplainerBot({
  problem,
  solution,
  activeStepIndex,
  onStepChange,
  defaultOpen = true,
}: QuestionExplainerBotProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [speechRate, setSpeechRate] = useState<number>(0.96);
  const [voiceState, setVoiceState] = useState<{
    active: boolean;
    paused: boolean;
    status: string | null;
  }>({ active: false, paused: false, status: null });

  const narrateCancelledRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const profile = useMemo(() => getComplexityProfile(problem), [problem]);
  const visualSteps = solution?.visualSteps ?? [];

  // Load & rank clearest system voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const list = synth.getVoices().slice().sort((a, b) => rankVoice(b) - rankVoice(a));
      setVoices(list);
      if (list.length > 0) {
        setSelectedVoiceURI((prev) => prev || list[0].voiceURI);
      }
    };
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const stopSpeech = useCallback(() => {
    narrateCancelledRef.current = true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState({ active: false, paused: false, status: null });
  }, []);

  // Open & reset explanation cleanly whenever the selected question changes
  useEffect(() => {
    stopSpeech();
    setIsOpen(true);
    setTurns([]);
  }, [problem.id, stopSpeech]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    if (turns.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [turns]);

  const speakUtterance = useCallback(
    (rawText: string, statusLabel: string): Promise<void> =>
      new Promise((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          setVoiceState({
            active: false,
            paused: false,
            status: "Voice playback unavailable in this browser.",
          });
          resolve();
          return;
        }
        const synth = window.speechSynthesis;
        const utter = new SpeechSynthesisUtterance(humanizeForSpeech(rawText));
        const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI) ?? voices[0];
        if (chosen) utter.voice = chosen;
        utter.rate = speechRate;
        utter.pitch = 1.0;

        setVoiceState({ active: true, paused: false, status: statusLabel });
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        synth.speak(utter);
      }),
    [voices, selectedVoiceURI, speechRate],
  );

  async function narrateAllSteps() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceState({
        active: false,
        paused: false,
        status: "Voice synthesis is unavailable in this browser.",
      });
      return;
    }
    stopSpeech();
    narrateCancelledRef.current = false;

    const intro = `${problem.title}. Pattern: ${problem.pattern}. Setup: ${problem.prompt} ${problem.intuitionConcept}`;
    await speakUtterance(intro, "Speaking: Problem Setup...");
    if (narrateCancelledRef.current) return;

    for (let i = 0; i < visualSteps.length; i++) {
      if (narrateCancelledRef.current) return;
      onStepChange(i);
      const st = visualSteps[i];
      await speakUtterance(
        `Step ${i + 1}: ${st.title}. ${st.decision}`,
        `Speaking: Step ${i + 1} of ${visualSteps.length}`,
      );
      if (narrateCancelledRef.current) return;
      await new Promise((r) => setTimeout(r, 320));
    }

    if (narrateCancelledRef.current) return;
    await speakUtterance(
      `Summary: Time complexity is ${problem.timeComplexity}, and space complexity is ${problem.spaceComplexity}. ${profile.spaceExplanation}`,
      "Speaking: Complexity Summary...",
    );
    if (!narrateCancelledRef.current) {
      setVoiceState({ active: false, paused: false, status: "Finished narration." });
    }
  }

  async function speakTextOnce(text: string, label: string) {
    stopSpeech();
    narrateCancelledRef.current = false;
    await speakUtterance(text, label);
    if (!narrateCancelledRef.current) {
      setVoiceState({ active: false, paused: false, status: null });
    }
  }

  function togglePauseResume() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (voiceState.paused) {
      synth.resume();
      setVoiceState((prev) => ({ ...prev, paused: false }));
    } else {
      synth.pause();
      setVoiceState((prev) => ({ ...prev, paused: true }));
    }
  }

  function askBot(queryText: string, useLiveApi = false) {
    const trimmed = queryText.trim();
    if (!trimmed || thinking) return;
    setInput("");

    if (!useLiveApi) {
      const reply = answerQuestionFromContext(
        trimmed,
        problem,
        solution,
        activeStepIndex,
        onStepChange,
      );
      setTurns((prev) => [
        ...prev,
        { id: Date.now() + prev.length, role: "user", text: trimmed },
        { id: Date.now() + prev.length + 1, role: "bot", title: reply.title, text: reply.text },
      ]);
      return;
    }

    const userTurnId = Date.now();
    const snapshotHistory = turns.slice(-6).map((t) => ({
      role: (t.role === "user" ? "user" : "assistant") as "user" | "assistant",
      text: t.text,
    }));
    setTurns((prev) => [...prev, { id: userTurnId, role: "user", text: trimmed }]);
    setThinking(true);

    void (async () => {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surface: "visualizer",
            problemId: problem.id,
            stepIndex: activeStepIndex,
            message: trimmed,
            language: "en",
            history: snapshotHistory,
          }),
        });
        const data = await res.json();
        if (res.ok && data.reply) {
          setTurns((prev) => [
            ...prev,
            {
              id: Date.now() + 1,
              role: "bot",
              title: data.title || `${problem.pattern} · Live AI`,
              text: data.reply,
            },
          ]);
          return;
        }
      } catch {
        // fallback cleanly to deterministic context answer below
      } finally {
        setThinking(false);
      }

      const fallback = answerQuestionFromContext(
        trimmed,
        problem,
        solution,
        activeStepIndex,
        onStepChange,
      );
      setTurns((prev) => [
        ...prev,
        { id: Date.now() + 2, role: "bot", title: fallback.title, text: fallback.text },
      ]);
    })();
  }

  const currentStep = visualSteps[activeStepIndex];

  return (
    <aside
      aria-label="Step-by-Step AI Question Explainer"
      className="surface-panel flex flex-col overflow-hidden rounded"
      style={{ borderColor: "var(--border-strong)" }}
    >
      {/* Masthead */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
        style={{ backgroundColor: "#111419", borderColor: "var(--border-strong)", color: "#f5eed8" }}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase" style={{ color: "#ff7a45" }}>
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            <span>STEP-BY-STEP EXPLAINER · LIVE</span>
          </div>
          <p className="truncate text-xs" style={{ color: "#c7c1ae" }}>
            #{problem.order} {problem.title}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded border px-2 py-1 font-mono-data text-[11px] font-bold uppercase"
          style={{ borderColor: "#485364", backgroundColor: "#1b222c", color: "#f5eed8" }}
        >
          <span>{isOpen ? "Hide" : "Open"}</span>
          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {isOpen && (
        <>
          {/* Crystal-Clear Voice Bar */}
          <div
            className="space-y-2 border-b px-4 py-2.5"
            style={{ backgroundColor: "var(--bg-well)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void narrateAllSteps()}
                className="btn-primary inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 font-mono-data text-[11px] font-bold uppercase"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Narrate All Steps</span>
              </button>

              {currentStep && (
                <button
                  type="button"
                  onClick={() =>
                    void speakTextOnce(
                      `Step ${activeStepIndex + 1}: ${currentStep.title}. ${currentStep.decision}`,
                      `Speaking: Step ${activeStepIndex + 1}`,
                    )
                  }
                  className="btn-secondary inline-flex min-h-8 cursor-pointer items-center gap-1 rounded border px-2 py-1 font-mono-data text-[11px] font-bold uppercase"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>Speak Step {activeStepIndex + 1}</span>
                </button>
              )}

              {voiceState.active && (
                <>
                  <button
                    type="button"
                    onClick={togglePauseResume}
                    aria-label={voiceState.paused ? "Resume speech" : "Pause speech"}
                    className="btn-secondary inline-flex min-h-8 cursor-pointer items-center gap-1 rounded border px-2 py-1 text-xs"
                  >
                    {voiceState.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={stopSpeech}
                    aria-label="Stop speech"
                    className="btn-secondary inline-flex min-h-8 cursor-pointer items-center gap-1 rounded border px-2 py-1 text-xs"
                  >
                    <Square className="h-3 w-3" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-data">
              <div className="flex items-center gap-1.5 min-w-0">
                <label htmlFor="explainer-voice" className="sr-only">
                  Select voice
                </label>
                {voices.length > 0 ? (
                  <select
                    id="explainer-voice"
                    value={selectedVoiceURI}
                    onChange={(e) => setSelectedVoiceURI(e.target.value)}
                    className="max-w-44 truncate rounded border px-1.5 py-0.5 text-[11px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--fg-primary)",
                    }}
                  >
                    {voices.slice(0, 12).map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--fg-secondary)" }}>
                    <VolumeX className="h-3 w-3" aria-hidden="true" />
                    System voices loading / text mode
                  </span>
                )}

                <select
                  aria-label="Voice speed"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number(e.target.value))}
                  className="rounded border px-1.5 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--fg-primary)",
                  }}
                >
                  <option value={0.88}>0.9x Clear</option>
                  <option value={0.96}>1.0x Natural</option>
                  <option value={1.12}>1.15x Brisk</option>
                </select>
              </div>

              {voiceState.status && (
                <span role="status" className="truncate font-semibold" style={{ color: "var(--accent-primary)" }}>
                  {voiceState.status}
                </span>
              )}
            </div>
          </div>

          {/* Scrollable Step-by-Step Guide & Interactive Chat Feed */}
          <div className="max-h-[540px] space-y-3 overflow-y-auto px-4 py-3">
            {/* 1. Problem Setup Card */}
            <div
              className="space-y-1.5 rounded border p-3"
              style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>01 // SETUP &amp; APPROACH</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void speakTextOnce(
                      `Setup for ${problem.title}. ${problem.prompt} Strategy: ${problem.intuitionConcept}`,
                      "Speaking: Setup",
                    )
                  }
                  aria-label="Speak setup explanation"
                  className="cursor-pointer rounded border p-1"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
                >
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--fg-primary)" }}>
                {problem.intuitionConcept}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 font-mono-data text-[11px]" style={{ color: "var(--fg-secondary)" }}>
                <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--border-subtle)" }}>
                  Input: {problem.inputDisplay}
                </span>
                <span className="rounded border px-1.5 py-0.5" style={{ borderColor: "var(--border-subtle)" }}>
                  {problem.targetDisplay}
                </span>
              </div>
            </div>

            {/* 2. Synchronized Step-by-Step Timeline */}
            {visualSteps.length > 0 && (
              <div className="space-y-1.5">
                <span className="block font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--fg-secondary)" }}>
                  02 // STEP-BY-STEP WALKTHROUGH (CLICK ANY STEP TO SYNC)
                </span>
                {visualSteps.map((st, idx) => {
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <button
                      key={st.iteration}
                      type="button"
                      onClick={() => onStepChange(idx)}
                      className="block w-full cursor-pointer rounded border p-2.5 text-left transition-colors"
                      style={{
                        backgroundColor: isCurrent ? "var(--accent-primary-soft)" : "var(--bg-canvas)",
                        borderColor: isCurrent ? "var(--accent-primary)" : "var(--border-subtle)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono-data text-[11px] font-bold uppercase"
                          style={{ color: isCurrent ? "var(--accent-primary)" : "var(--fg-primary)" }}
                        >
                          Step {idx + 1} · {st.title}
                        </span>
                        <span className="font-mono-data text-[10px]" style={{ color: "var(--fg-muted)" }}>
                          Line {st.pseudocodeLine}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug" style={{ color: "var(--fg-secondary)" }}>
                        {st.decision}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3. Exact Complexity Proof */}
            <div
              className="space-y-1 rounded border p-2.5"
              style={{ backgroundColor: "var(--bg-well)", borderColor: "var(--border-subtle)" }}
            >
              <span className="font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                03 // ACCURATE COMPLEXITY PROOF
              </span>
              <p className="text-xs leading-snug" style={{ color: "var(--fg-primary)" }}>
                <strong>Time {problem.timeComplexity}</strong> vs {profile.naiveLabel} ({profile.optimalSampleOps} vs{" "}
                {profile.naiveSampleOps} ops). <strong>Space {problem.spaceComplexity}</strong>: {profile.spaceExplanation}
              </p>
            </div>

            {/* 4. Interactive Q&A Messages */}
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={turn.role === "user" ? "flex justify-end" : "rounded border p-2.5"}
                style={
                  turn.role === "bot"
                    ? { backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-strong)" }
                    : undefined
                }
              >
                {turn.role === "user" ? (
                  <p
                    className="max-w-[85%] rounded border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: "var(--accent-primary-soft)",
                      borderColor: "var(--accent-primary)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    {turn.text}
                  </p>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                        {turn.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => void speakTextOnce(turn.text, "Speaking answer...")}
                        aria-label="Speak answer aloud"
                        className="cursor-pointer rounded border p-1"
                        style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}
                      >
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--fg-primary)" }}>
                      {turn.text}
                    </p>
                  </div>
                )}
              </div>
            ))}
            {thinking && (
              <div
                className="flex items-center gap-2 rounded border p-2.5 text-xs"
                style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-strong)", color: "var(--fg-secondary)" }}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
                <span>Thinking with live AI…</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Question Chips + Ask Input */}
          <div className="space-y-2 border-t p-3" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-well)" }}>
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
              {[
                "Explain Setup",
                "Explain Current Step",
                "Why Time & Space?",
                "Explain Code",
                "Common Mistakes",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askBot(q, false)}
                  className="shrink-0 cursor-pointer whitespace-nowrap rounded border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--fg-primary)",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askBot(input, true);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                disabled={thinking}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Ask the step-by-step question explainer"
                placeholder={`Ask Gemini AI anything about ${problem.title}…`}
                className="min-h-9 flex-1 rounded border px-2.5 py-1 text-xs"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--fg-primary)",
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || thinking}
                aria-label="Send explainer question"
                className="btn-primary inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded border px-2.5 disabled:opacity-40"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </>
      )}
    </aside>
  );
}
