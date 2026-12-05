"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, Sparkles, Volume2 } from "lucide-react";
import type { DsaProblemSpec } from "@/lib/dsa/problems.public";
import type { TutorLanguage } from "@/types/tutoring";

export interface OpenChatMessage {
  id: number;
  role: "user" | "assistant";
  title?: string;
  text: string;
  model?: string;
  usedLiveAi?: boolean;
}

export const QUICK_AI_CARDS = [
  {
    id: "pattern",
    label: "Explain Pattern",
    prompt: "Explain the core pattern and intuition for this problem in simple words.",
  },
  {
    id: "start",
    label: "How to Start",
    prompt: "How should I set up the initial pointers or variables and take Step 1 without spoiling the final answer?",
  },
  {
    id: "complexity",
    label: "Time & Space",
    prompt: "Explain why the optimal time and space complexity hold compared to brute force.",
  },
  {
    id: "different",
    label: "New Question",
    prompt: "Write a simple different coding question (not Binary Search — pick Arrays, Two Pointers, Stack, or Strings) with a tiny sample input so we can solve it step by step.",
  },
] as const;

interface Props {
  problem: DsaProblemSpec;
  language: TutorLanguage;
  providerBadge?: string;
  initialMessages?: OpenChatMessage[];
  compact?: boolean;
  queuedPrompt?: { id: number; text: string } | null;
}

export function LiveOpenAiChatCard({
  problem,
  language,
  providerBadge = "GEMINI AI",
  compact = false,
  queuedPrompt = null,
}: Props) {
  const [messages, setMessages] = useState<OpenChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastQueuedId = useRef<number | null>(null);
  const hi = language === "hi";

  useEffect(() => {
    setMessages([]);
    setError(null);
  }, [problem.id]);

  useEffect(() => {
    if (queuedPrompt && queuedPrompt.id !== lastQueuedId.current) {
      lastQueuedId.current = queuedPrompt.id;
      void askLiveAi(queuedPrompt.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  useEffect(() => {
    if (messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, loading]);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((item) =>
      item.lang.toLowerCase().startsWith(language === "hi" ? "hi" : "en"),
    );
    if (v) utter.voice = v;
    window.speechSynthesis.speak(utter);
  }

  async function askLiveAi(rawPrompt: string) {
    const trimmed = rawPrompt.trim();
    if (!trimmed || loading) return;

    setDraft("");
    setError(null);
    const userMsg: OpenChatMessage = {
      id: Date.now(),
      role: "user",
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surface: "tutor",
          problemId: problem.id,
          message: trimmed,
          language,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.reply) {
        setError(data.error || "Could not get AI response. Try again.");
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          title: data.title || `${problem.pattern} · Live AI`,
          text: data.reply,
          model: data.model,
          usedLiveAi: Boolean(data.usedLiveAi),
        },
      ]);
    } catch {
      setError("Network error while reaching AI tutor. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-label="Unlimited Live AI Q&A Chatbot"
      className={compact ? "surface-panel rounded p-4 sm:p-5" : "space-y-3"}
    >
      {compact && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
          <h2 className="flex items-center gap-2 text-base font-bold" style={{ color: "var(--fg-primary)" }}>
            <Bot className="h-4 w-4" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
            <span>{hi ? "AI से कोई भी प्रश्न पूछें" : `Continue Chatting with Live AI (#${problem.order})`}</span>
          </h2>
          <span className="studio-chat-badge">UNLIMITED · {providerBadge}</span>
        </div>
      )}

      {/* Simple 1-Click Starter Cards */}
      <div className="grid grid-cols-2 gap-1.5" aria-label="Quick AI help cards">
        {QUICK_AI_CARDS.map((card) => (
          <button
            key={card.id}
            type="button"
            disabled={loading}
            onClick={() => void askLiveAi(card.prompt)}
            className="flex cursor-pointer items-center justify-between gap-1.5 rounded border px-2.5 py-2 text-left text-xs font-semibold transition-colors disabled:opacity-50"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-strong)",
              color: "var(--fg-primary)",
              minHeight: "38px",
            }}
          >
            <span className="truncate">{card.label}</span>
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
          </button>
        ))}
      </div>

      {/* Live AI Chat Feed */}
      <div aria-live="polite" className="studio-guidance studio-chat-feed">
        {messages.length === 0 ? (
          <div className="studio-chat-tutor">
            <span className="studio-chat-meta">Live AI Assistant · {providerBadge}</span>
            <p>
              {hi
                ? `"${problem.title}" के बारे में कोई भी सवाल पूछें या ऊपर दिए गए कार्ड पर क्लिक करें। यह आपकी 3-turn ग्रेडिंग लिमिट खर्च नहीं करता।`
                : `Ask anything about "${problem.title}" or tap any quick card above. Unlimited live AI answers — zero grading turns used.`}
            </p>
          </div>
        ) : (
          messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="studio-chat-user">
                <span className="studio-chat-meta" style={{ color: "var(--accent-primary)" }}>
                  You
                </span>
                <p>{msg.text}</p>
              </div>
            ) : (
              <div key={msg.id} className="studio-chat-tutor">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="studio-chat-meta" style={{ color: "var(--accent-primary)", marginBottom: 0 }}>
                    {msg.title || "Live AI Tutor"}
                  </span>
                  {msg.model && (
                    <span
                      className="rounded px-1.5 py-0.5 font-mono-data text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        color: "var(--fg-secondary)",
                      }}
                    >
                      {msg.usedLiveAi ? msg.model : "offline"}
                    </span>
                  )}
                </div>
                <p>{msg.text}</p>
                <button
                  type="button"
                  onClick={() => speakText(msg.text)}
                  className="studio-plain mt-1"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Read aloud</span>
                </button>
              </div>
            ),
          )
        )}
        {loading && (
          <div className="studio-chat-tutor flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
            <span className="text-xs font-medium" style={{ color: "var(--fg-secondary)" }}>
              Thinking with {providerBadge}…
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p role="alert" className="studio-error">
          {error}
        </p>
      )}

      {/* Open AI Question Input */}
      <form
        className="studio-chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          void askLiveAi(draft);
        }}
      >
        <input
          type="text"
          value={draft}
          disabled={loading}
          maxLength={2000}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Ask live AI tutor any question"
          placeholder={hi ? `AI से #${problem.order} के बारे में पूछें…` : `Ask live AI anything about #${problem.order}…`}
        />
        <button
          type="submit"
          disabled={!draft.trim() || loading}
          aria-label="Send live AI question"
          className="btn-primary"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
