"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Bot, Code2, Lightbulb, Mic, MicOff, NotebookPen, PencilLine, Send, Sparkles, Table2, Volume2 } from "lucide-react";
import Link from "next/link";
import { getDsaProblemById } from "@/lib/dsa/problems.public";
import { MAX_INPUT_LENGTH } from "@/lib/tutoring/concept-card.public";
import type { InterventionKind, PublicRunSnapshot } from "@/types/tutoring";
import { LiveOpenAiChatCard, QUICK_AI_CARDS } from "./LiveOpenAiChatCard";
import { StudioCodeLab } from "./StudioCodeLab";
import { StudioScratchpad } from "./StudioScratchpad";
import { StudioTraceBuilder, blankRow, serializeTable } from "./StudioTraceBuilder";
import type { StudioTabMode } from "@/lib/guide/feature-guide";

export type StudioConfidence = "unsure" | "somewhat" | "quite";
type Intervention = PublicRunSnapshot["turns"][number];
const titles: Record<InterventionKind, string> = {
  HINT_1: "Hint 1 · Guided Discovery", HINT_2: "Hint 2 · Specific Scaffolding",
  NEUTRAL_CLARIFICATION: "Neutral Clarification", REDIRECT: "Return to the exercise",
  CORRECT_COMPLETION: "Reasoning verified", REVEAL_SOLUTION: "Solution opened",
  REDIRECT_AND_REVEAL_SOLUTION: "Solution opened",
};

function ReadAloud({ turn, language }: { turn: Intervention; language: string }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const engine = window.speechSynthesis;
    if (!engine) return;
    const refresh = () => setVoice(engine.getVoices().find(v => v.localService && v.lang.toLowerCase().startsWith(language)) ?? null);
    refresh();
    engine.addEventListener("voiceschanged", refresh);
    return () => { engine.removeEventListener("voiceschanged", refresh); engine.cancel(); };
  }, [language]);
  if (!voice) return null;
  return <button type="button" className="studio-plain" onClick={() => {
    if (reading) { window.speechSynthesis.cancel(); setReading(false); return; }
    const message = new SpeechSynthesisUtterance(turn.tutorMessage);
    message.voice = voice;
    message.onend = message.onerror = () => setReading(false);
    setReading(true);
    window.speechSynthesis.speak(message);
  }}><Volume2 />{reading ? "Stop reading" : "Read aloud"}</button>;
}

interface Props {
  snapshot: PublicRunSnapshot;
  initialTab?: StudioTabMode;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmitAttempt: (text: string, confidence?: StudioConfidence) => Promise<boolean>;
  onShowSolution: () => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function TutorWorkspace({snapshot, initialTab = "text", isSubmitting, errorMessage, onSubmitAttempt, onShowSolution}: Props) {
  const [mode, setMode] = useState<StudioTabMode>(initialTab);
  useEffect(() => {
    setMode(initialTab);
  }, [initialTab]);
  const [text, setText] = useState("");
  const [rows, setRows] = useState([blankRow()]);
  const [finalIndex, setFinalIndex] = useState("");
  const [count, setCount] = useState("");
  const [notes, setNotes] = useState("");
  const [confidence, setConfidence] = useState<StudioConfidence | "">("");
  const [chatDraft, setChatDraft] = useState("");
  const [chatMode, setChatMode] = useState<"graded" | "ask">("graded");
  const [queuedPrompt, setQueuedPrompt] = useState<{ id: number; text: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chatFeedEndRef = useRef<HTMLDivElement | null>(null);
  const lastComposition = useRef(-1000);
  const activeProblem = getDsaProblemById(snapshot.problemId || "bs-canonical");
  const providerTag =
    snapshot.providerMode === "gemini"
      ? "GEMINI AI"
      : snapshot.providerMode === "mistral"
        ? "MISTRAL AI"
        : snapshot.providerMode === "openrouter"
          ? "OPENROUTER"
          : "FALLBACK";
  const latest = snapshot.turns.at(-1);
  const hi = snapshot.language === "hi";
  const answer = mode === "table" ? serializeTable(rows, finalIndex, count, notes) : text;
  const overLimit = answer.length > MAX_INPUT_LENGTH;
  const chatOverLimit = chatDraft.length > MAX_INPUT_LENGTH;
  const attemptsLeft = snapshot.maxTurns - snapshot.learnerTurns;

  useEffect(() => {
    if (snapshot.turns.length > 0) {
      chatFeedEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [snapshot.turns.length]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
    };
  }, []);

  function toggleVoice() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      setVoiceNote(null);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNote(
        hi
          ? "इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है। लिखने, ट्रेस तालिका या स्क्रैचपैड का उपयोग करें।"
          : "Voice dictation is unavailable in this browser. Continue with Free Text, Trace Table, or Scratchpad.",
      );
      return;
    }
    try {
      const rec = new SpeechCtor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = hi ? "hi-IN" : "en-US";
      const baseDraft = text.trimEnd();
      rec.onresult = (ev) => {
        const spoken: string[] = [];
        for (let i = 0; i < ev.results.length; i++) {
          spoken.push(ev.results[i][0]?.transcript ?? "");
        }
        const merged = [baseDraft, spoken.join(" ").trim()].filter(Boolean).join(" ").slice(0, MAX_INPUT_LENGTH);
        setText(merged);
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNote("Microphone permission denied or voice input interrupted. Your draft is preserved.");
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
      setVoiceNote(
        hi
          ? "सुन रहा हूँ… अपने चरण बोलें, फिर भेजने से पहले पाठ जाँचें।"
          : "Listening… speak your reasoning, then review or edit before submitting.",
      );
    } catch {
      setListening(false);
      setVoiceNote("Could not start voice dictation. Please type your explanation below.");
    }
  }

  function clearTable() { setRows([blankRow()]); setCount(""); setFinalIndex(""); setNotes(""); }
  async function submitChat() {
    if (isSubmitting || chatOverLimit) return;
    const msg = chatDraft.trim();
    if (!msg) return;
    const asksDifferentProblem =
      /\b(?:different|another|diff|new|other)\s+(?:question|problem|challenge|topic|algo|algorithm)\b/i.test(msg) ||
      /\binstead\s+of\s+binary\s+search\b/i.test(msg) ||
      /^(?:write|create|generate|give\s+me|ask\s+me)\s+(?:a|an|one)\s+(?:simple\s+|easy\s+|new\s+|different\s+)?(?:question|problem|puzzle|example)/i.test(
        msg,
      );
    if (asksDifferentProblem) {
      setChatDraft("");
      setChatMode("ask");
      setQueuedPrompt({ id: Date.now(), text: msg });
      return;
    }
    if (await onSubmitAttempt(msg, confidence || undefined)) {
      setChatDraft("");
      setConfidence("");
    }
  }
  async function submit() {
    if (mode === "pad" || mode === "code" || isSubmitting || overLimit) return;
    if (await onSubmitAttempt(answer, confidence || undefined)) {
      if (mode === "table") clearTable();
      else setText("");
      setConfidence("");
    }
  }

  return <div className="studio-layout">
    <section aria-labelledby="composer-heading" className="studio-editor">
      <div className="studio-editor-head"><h2 id="composer-heading">{hi ? "अपना तर्क लिखें" : "Your reasoning"}</h2><span>Turn {snapshot.learnerTurns} / {snapshot.maxTurns}</span></div>
      <div className="studio-tabs" role="group" aria-label="Reasoning tools">
        <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}><PencilLine />Free Text</button>
        <button type="button" aria-pressed={mode === "table"} onClick={() => setMode("table")}><Table2 />Trace Table</button>
        <button type="button" aria-pressed={mode === "code"} onClick={() => setMode("code")}><Code2 />Code Lab</button>
        <button type="button" aria-pressed={mode === "pad"} onClick={() => setMode("pad")}><NotebookPen />Scratchpad</button>
      </div>
      {mode === "code" && (
        <StudioCodeLab
          problemId={snapshot.problemId || "bs-canonical"}
          disabled={isSubmitting}
          onAttachCodeToReasoning={(summary) => {
            setText((previous) => [previous.trimEnd(), summary].filter(Boolean).join("\n\n"));
            setMode("text");
          }}
        />
      )}
      <div hidden={mode !== "pad"}><StudioScratchpad onAttach={value => { setText(previous => [previous.trimEnd(), value].filter(Boolean).join("\n")); setMode("text"); }} /></div>
      <form hidden={mode === "pad" || mode === "code"} onSubmit={e => { e.preventDefault(); void submit(); }}>
        <fieldset disabled={isSubmitting}>
          {mode === "text" && <div className="studio-text-entry"><label className="sr-only" htmlFor="reasoning-input">Binary Search reasoning explanation</label>
            <textarea id="reasoning-input" rows={7} placeholder={hi ? "अपने खोज के चरण यहाँ लिखें…" : "Walk through your search, one comparison at a time…"} maxLength={MAX_INPUT_LENGTH} value={text}
              onChange={e => setText(e.target.value)} onCompositionEnd={e => { lastComposition.current = e.timeStamp; }}
              onKeyDown={e => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229 && e.timeStamp - lastComposition.current > 100) {
                  e.preventDefault(); void submit();
                }
              }} />
            <div className="studio-entry-footer">
              <span>Ctrl / ⌘ + Enter to submit</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleVoice}
                  aria-pressed={listening}
                  className="inline-flex min-h-8 items-center gap-1 rounded px-2 text-xs font-semibold"
                  style={{
                    color: listening ? "var(--accent-primary-fg)" : "var(--accent-primary)",
                    backgroundColor: listening ? "var(--accent-primary)" : "var(--accent-primary-soft)",
                  }}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{listening ? "Stop voice" : "Voice"}</span>
                </button>
                <span>{text.length} / {MAX_INPUT_LENGTH}</span>
              </div>
            </div>
            {voiceNote && (
              <p role="status" className="mt-2 text-xs" style={{ color: "var(--fg-secondary)" }}>
                {voiceNote}
              </p>
            )}
          </div>}
          {mode === "table" && <StudioTraceBuilder rows={rows} setRows={setRows} finalIndex={finalIndex} setFinalIndex={setFinalIndex} count={count} setCount={setCount} notes={notes} setNotes={setNotes} onClear={clearTable} />}
          <div className="studio-submit-row">
            <label htmlFor="studio-confidence">How confident are you?
              <select id="studio-confidence" value={confidence} onChange={e => setConfidence(e.target.value as StudioConfidence | "")}>
                <option value="">Skip reflection</option><option value="unsure">Not sure yet</option><option value="somewhat">Somewhat confident</option><option value="quite">Quite confident</option>
              </select>
            </label>
            <button className="btn-primary" type="submit" disabled={overLimit || isSubmitting}>{isSubmitting ? "Reviewing…" : hi ? "उत्तर भेजें" : "Submit Attempt"}<ArrowUpRight /></button>
          </div>
          {overLimit && <p role="alert" className="studio-error">Shorten your submission to {MAX_INPUT_LENGTH} characters. Your current draft has {answer.length}.</p>}
        </fieldset>
      </form>
      {errorMessage && <p role="alert" className="studio-error">{errorMessage}</p>}
    </section>
    <aside className="studio-companion" aria-label="Interactive AI Learning Tutor Chatbot">
      <div className="studio-companion-head">
        <h2><Bot />{hi ? "AI ट्यूटर चैटबॉट" : "AI Learning Tutor"}</h2>
        <span className="studio-chat-badge">#{String(activeProblem.order).padStart(2, "0")} · {providerTag}</span>
      </div>

      {/* Simple Mode Switch Cards: Official 3-Turn Check vs Unlimited Live AI Chat */}
      <div className="studio-mode-switch" role="group" aria-label="Tutor chat mode">
        <button
          type="button"
          aria-pressed={chatMode === "graded"}
          onClick={() => setChatMode("graded")}
        >
          {hi ? "तर्क जाँच (3 मौके)" : "Graded Check (3 Turns)"}
        </button>
        <button
          type="button"
          aria-pressed={chatMode === "ask"}
          onClick={() => setChatMode("ask")}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {hi ? "AI चैट (सीमित नहीं)" : "Ask AI Chat"}
        </button>
      </div>

      <div hidden={chatMode !== "ask"}>
        <LiveOpenAiChatCard
          problem={activeProblem}
          language={snapshot.language}
          providerBadge={providerTag}
          queuedPrompt={queuedPrompt}
        />
      </div>

      <div hidden={chatMode !== "graded"} className="flex flex-col gap-3">
        {/* Live Conversational Multi-Turn Chat Stream */}
        <div aria-live="polite" className="studio-guidance studio-chat-feed">
          <div className="studio-chat-tutor">
            <span className="studio-chat-meta">TraceWise Tutor · Question #{activeProblem.order}</span>
            <p>
              {hi
                ? `नमस्ते! "${activeProblem.title}" पर अपने चरण-दर-चरण तर्क लिखें या कोई भी सवाल पूछें।`
                : `Walk through your reasoning for "${activeProblem.title}" below, or tap a quick AI card for instant help.`}
            </p>
          </div>

          {snapshot.turns.length === 0 && (
            <div className="grid grid-cols-2 gap-1.5" aria-label="Quick AI starter cards">
              {QUICK_AI_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setChatMode("ask");
                    setQueuedPrompt({ id: Date.now(), text: card.prompt });
                  }}
                  className="studio-quick-card"
                >
                  <span className="truncate">{card.label}</span>
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {snapshot.turns.map((turn) => {
            const isLatest = latest?.turnNumber === turn.turnNumber;
            return (
              <div key={turn.turnNumber} className="space-y-2">
                <div className="studio-chat-user">
                  <span className="studio-chat-meta" style={{ color: "var(--accent-primary)" }}>
                    You · Turn {turn.turnNumber}
                  </span>
                  <p>{turn.learnerMessage || "(Empty submission)"}</p>
                </div>
                <div className="studio-chat-tutor">
                  <span className="studio-chat-meta">TraceWise Tutor · Turn {turn.turnNumber}</span>
                  {isLatest ? (
                    <h3><Lightbulb />{titles[turn.intervention]}</h3>
                  ) : (
                    <strong className="mb-1 block text-xs" style={{ color: "var(--accent-primary)" }}>
                      {titles[turn.intervention]}
                    </strong>
                  )}
                  <p>{turn.tutorMessage}</p>
                  <ReadAloud key={`${turn.turnNumber}-${snapshot.language}`} turn={turn} language={snapshot.language} />
                </div>
              </div>
            );
          })}
          <div ref={chatFeedEndRef} />
        </div>

        {/* Direct Chat Message Input inside the Tutor Chatbot (shares exact 3-turn cap) */}
        <form
          className="studio-chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitChat();
          }}
        >
          <input
            type="text"
            value={chatDraft}
            disabled={isSubmitting}
            maxLength={MAX_INPUT_LENGTH}
            onChange={(e) => setChatDraft(e.target.value)}
            aria-label="Reply directly in tutor chat"
            placeholder={hi ? "यहाँ चैट में उत्तर लिखें…" : `Chat your reasoning for #${activeProblem.order}…`}
          />
          <button
            type="submit"
            disabled={!chatDraft.trim() || chatOverLimit || isSubmitting}
            aria-label="Send chat reply to tutor"
            className="btn-primary"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <dl className="studio-budget"><div><dt>Attempts remaining</dt><dd>{attemptsLeft}</dd></div><div><dt>Hints received</dt><dd>{snapshot.hintsUsed} / {snapshot.maxHints}</dd></div></dl>
        <Link className="studio-reference" href="/learn"><BookOpen />Open Concept Card<ArrowUpRight /></Link>
        <div className="studio-reveal"><button type="button" disabled={isSubmitting} onClick={onShowSolution}>{hi ? "समाधान देखें" : "Show Solution"}</button><span>Ends this run and opens the worked trace.</span></div>
      </div>
    </aside>
  </div>;
}
