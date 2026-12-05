"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Compass,
  HelpCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import {
  FEATURE_GUIDE_ENTRIES,
  SUGGESTED_GUIDE_QUESTIONS,
  matchFeatureGuideQuery,
  type FeatureGuideEntry,
  type GuideMatchResult,
} from "@/lib/guide/feature-guide";
import type { PublicRunSnapshot } from "@/types/tutoring";

interface GuideExchange {
  id: number;
  question: string;
  response: GuideMatchResult;
  liveReply?: { text: string; title: string; usedLiveAi: boolean } | null;
}

export function FeatureGuideBot() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [filterText, setFilterText] = useState("");
  const [loading, setLoading] = useState(false);
  const [exchanges, setExchanges] = useState<GuideExchange[]>([]);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [sessionStatus, setSessionStatus] = useState<{
    loaded: boolean;
    label: string;
    href: string;
  }>({ loaded: false, label: "Ready (Turn 0 / 3)", href: "/practice" });

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  // Listen for shell header trigger ("Product Guide") & Escape key
  useEffect(() => {
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("tracewise:open-guide", onOpenEvent);
    return () => window.removeEventListener("tracewise:open-guide", onOpenEvent);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => inputRef.current?.focus());

    // Read-only session status check (never modifies tutoring session!)
    fetch("/api/runs", { method: "GET", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { hasRun?: boolean; snapshot?: PublicRunSnapshot | null } | null) => {
        if (!data || !data.hasRun || !data.snapshot) {
          setSessionStatus({ loaded: true, label: "No active turn yet (Turn 0 / 3)", href: "/practice" });
        } else if (data.snapshot.status === "COMPLETED") {
          setSessionStatus({
            loaded: true,
            label: `Session Completed (${data.snapshot.receipt?.understandingLabel ?? "Report Ready"})`,
            href: `/practice?problem=${data.snapshot.problemId}`,
          });
        } else {
          setSessionStatus({
            loaded: true,
            label: `Active Run · Turn ${data.snapshot.learnerTurns} / ${data.snapshot.maxTurns} · Hints ${data.snapshot.hintsUsed} / ${data.snapshot.maxHints}`,
            href: `/practice?problem=${data.snapshot.problemId}`,
          });
        }
      })
      .catch(() => undefined);

    return () => window.removeEventListener("keydown", onKey);
  }, [open, pathname]);

  useEffect(() => {
    if (open && exchanges.length > 0) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [exchanges, loading, open]);

  function askQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;
    setInput("");
    setLoading(true);

    const response = matchFeatureGuideQuery(trimmed);
    if (response.kind !== "clarify_suggestions") {
      setExchanges((prev) => [
        ...prev,
        { id: Date.now() + prev.length, question: trimmed, response },
      ]);
      setLoading(false);
      return;
    }

    void (async () => {
      let liveReply: GuideExchange["liveReply"] = null;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surface: "guide",
            problemId: "bs-canonical",
            message: trimmed,
            language: "en",
          }),
        });
        const data = await res.json();
        if (res.ok && data.reply) {
          liveReply = {
            title: data.title || "Ask TraceWise · Live AI",
            text: data.reply,
            usedLiveAi: Boolean(data.usedLiveAi),
          };
        }
      } catch {
        liveReply = null;
      } finally {
        setExchanges((prev) => [
          ...prev,
          { id: Date.now() + prev.length, question: trimmed, response, liveReply },
        ]);
        setLoading(false);
      }
    })();
  }

  function navigateFeature(href: string) {
    router.push(href);
    if (window.innerWidth < 768) {
      setOpen(false);
    }
  }

  const filteredSuggestions = SUGGESTED_GUIDE_QUESTIONS.filter((q) =>
    !filterText.trim() ? true : q.toLowerCase().includes(filterText.trim().toLowerCase()),
  );

  function renderFeatureCard(entry: FeatureGuideEntry, exchangeKey: string, compact = false) {
    const cardKey = `${exchangeKey}:${entry.id}`;
    const isExpanded = Boolean(expandedCards[cardKey]);

    return (
      <div
        key={entry.id}
        className="rounded border px-3 py-2.5"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-strong)",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-mono-data text-[10px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
              {entry.category}
            </span>
            <h4 className="truncate text-xs font-bold" style={{ color: "var(--fg-primary)" }}>
              {entry.title}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => navigateFeature(entry.actionHref)}
            className="btn-primary inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded border px-2.5 py-1 font-mono-data text-[11px] font-bold uppercase"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <span>Try it</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-xs leading-snug" style={{ color: "var(--fg-secondary)" }}>
          {entry.shortExplanation}
        </p>

        {!compact && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t pt-1.5" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="flex flex-wrap gap-1">
              {entry.followUps.slice(0, 2).map((fq) => (
                <button
                  key={fq}
                  type="button"
                  onClick={() => askQuestion(fq)}
                  className="cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--bg-well)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--fg-primary)",
                  }}
                >
                  {fq}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setExpandedCards((prev) => ({ ...prev, [cardKey]: !prev[cardKey] }))
              }
              className="cursor-pointer font-mono-data text-[10px] font-bold uppercase underline"
              style={{ color: "var(--fg-muted)" }}
            >
              {isExpanded ? "Hide steps" : "Steps"}
            </button>
          </div>
        )}

        {!compact && isExpanded && (
          <ol className="mt-2 list-decimal space-y-1 border-t pt-2 pl-4 text-[11px]" style={{ borderColor: "var(--border-subtle)", color: "var(--fg-secondary)" }}>
            {entry.howItWorks.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Persistent Floating Product Guide Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="tracewise-feature-guide-drawer"
        className="btn-primary fixed bottom-5 right-5 z-50 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border px-4 py-2 font-mono-data text-xs font-bold uppercase tracking-wider shadow-lg"
        style={{ borderColor: "var(--border-strong)" }}
      >
        <HelpCircle className="h-4 w-4" aria-hidden="true" />
        <span>Ask TraceWise</span>
      </button>

      {/* Expandable Side Panel (Desktop) / Bottom Sheet (Mobile) */}
      {open && (
        <section
          id="tracewise-feature-guide-drawer"
          role="dialog"
          aria-label="TraceWise Product & Feature Guide"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] w-full flex-col rounded-t border shadow-2xl sm:inset-x-auto sm:bottom-20 sm:right-5 sm:w-[440px] sm:rounded"
          style={{
            backgroundColor: "var(--bg-panel)",
            borderColor: "var(--border-strong)",
            color: "var(--fg-primary)",
          }}
        >
          {/* Drawer Masthead */}
          <div
            className="flex items-center justify-between gap-2 border-b px-4 py-3"
            style={{
              backgroundColor: "#111419",
              borderColor: "var(--border-strong)",
              color: "#f5eed8",
            }}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono-data text-xs font-bold uppercase" style={{ color: "#ff7a45" }}>
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>FEATURE GUIDE</span>
              </div>
              <p className="truncate text-xs" style={{ color: "#c7c1ae" }}>
                Product help · Separate from learning turns
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Feature Guide"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border text-xs"
              style={{
                borderColor: "#485364",
                backgroundColor: "#1b222c",
                color: "#f5eed8",
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Boundary & Session Continuity Strip */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11px] font-mono-data"
            style={{
              backgroundColor: "var(--bg-well)",
              borderColor: "var(--border-subtle)",
              color: "var(--fg-secondary)",
            }}
          >
            <span className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--fg-primary)" }}>
              <ShieldCheck className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
              {sessionStatus.label}
            </span>
            {pathname !== "/practice" && (
              <button
                type="button"
                onClick={() => navigateFeature(sessionStatus.href)}
                className="cursor-pointer font-bold uppercase underline"
                style={{ color: "var(--accent-primary)" }}
              >
                Learning Session →
              </button>
            )}
          </div>

          {/* Search & Suggested Questions */}
          <div className="border-b px-4 py-2.5 space-y-2" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: "var(--fg-muted)" }}
                aria-hidden="true"
              />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                aria-label="Filter suggested feature questions"
                placeholder="Search features (e.g., Scratchpad, Hints, Visualizer)…"
                className="w-full rounded border py-1.5 pl-8 pr-2.5 text-xs"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--fg-primary)",
                }}
              />
            </div>

            <div
              className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5"
              aria-label="Suggested feature guide questions"
            >
              {filteredSuggestions.length > 0 ? (
                filteredSuggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => askQuestion(q)}
                    className="shrink-0 cursor-pointer whitespace-nowrap rounded border px-2.5 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      backgroundColor: "var(--bg-well)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--fg-primary)",
                    }}
                  >
                    {q}
                  </button>
                ))
              ) : (
                <span className="text-[11px]" style={{ color: "var(--fg-secondary)" }}>
                  No match — press Enter to ask directly.
                </span>
              )}
            </div>
          </div>

          {/* Conversation & Feature Card Feed */}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
            {exchanges.length === 0 ? (
              <div className="space-y-2 rounded border p-3" style={{ backgroundColor: "var(--bg-well)", borderColor: "var(--border-subtle)" }}>
                <div className="flex items-center gap-1.5 font-mono-data text-[11px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quick Start</span>
                </div>
                <p className="text-xs" style={{ color: "var(--fg-secondary)" }}>
                  Ask how any tool or session rule works.
                </p>
                <div className="grid gap-1.5">
                  {[FEATURE_GUIDE_ENTRIES[0], FEATURE_GUIDE_ENTRIES[2], FEATURE_GUIDE_ENTRIES[4]].map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => askQuestion(e.sampleQuestions[0])}
                      className="flex cursor-pointer items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs font-medium"
                      style={{
                        backgroundColor: "var(--bg-panel)",
                        borderColor: "var(--border-strong)",
                        color: "var(--fg-primary)",
                      }}
                    >
                      <span>{e.sampleQuestions[0]}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              exchanges.map((ex) => (
                <div key={ex.id} className="space-y-1.5">
                  <div className="flex justify-end">
                    <p
                      className="max-w-[85%] rounded border px-2.5 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: "var(--accent-primary-soft)",
                        borderColor: "var(--accent-primary)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      {ex.question}
                    </p>
                  </div>

                  {ex.response.kind === "feature_card" &&
                    renderFeatureCard(ex.response.entry, String(ex.id))}

                  {ex.response.kind === "redirect_to_session" && (
                    <div
                      className="space-y-1.5 rounded border p-2.5"
                      style={{
                        backgroundColor: "var(--accent-amber-soft)",
                        borderColor: "var(--accent-amber)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-mono-data text-[10px] font-bold uppercase" style={{ color: "var(--accent-amber)" }}>
                          <Compass className="h-3 w-3" aria-hidden="true" />
                          <span>ROUTE TO LEARNING SESSION</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateFeature("/practice")}
                          className="btn-primary inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border px-2 py-0.5 font-mono-data text-[10px] font-bold uppercase"
                          style={{ borderColor: "var(--border-strong)" }}
                        >
                          <span>Studio</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-xs leading-snug" style={{ color: "var(--fg-primary)" }}>
                        {ex.response.reason}
                      </p>
                    </div>
                  )}

                  {ex.response.kind === "unavailable_feature" && (
                    <div className="space-y-1.5 rounded border p-2.5" style={{ backgroundColor: "var(--bg-well)", borderColor: "var(--border-strong)" }}>
                      <div className="flex items-center gap-1.5 font-mono-data text-[10px] font-bold uppercase" style={{ color: "var(--accent-red)" }}>
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        <span>NOT CURRENTLY AVAILABLE</span>
                      </div>
                      <p className="text-xs" style={{ color: "var(--fg-primary)" }}>
                        {ex.response.unavailableReason}
                      </p>
                      <div className="space-y-1">
                        {ex.response.alternatives.map((alt) =>
                          renderFeatureCard(alt, String(ex.id), true),
                        )}
                      </div>
                    </div>
                  )}

                  {ex.response.kind === "clarify_suggestions" && (
                    <div className="space-y-1.5 rounded border p-2.5" style={{ backgroundColor: "var(--bg-well)", borderColor: "var(--border-strong)" }}>
                      {ex.liveReply && (
                        <div className="mb-2 space-y-1 rounded border p-2" style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}>
                          <span className="font-mono-data text-[10px] font-bold uppercase" style={{ color: "var(--accent-primary)" }}>
                            {ex.liveReply.title}
                          </span>
                          <p className="text-xs leading-snug" style={{ color: "var(--fg-primary)" }}>
                            {ex.liveReply.text}
                          </p>
                        </div>
                      )}
                      <p className="text-xs font-medium" style={{ color: "var(--fg-primary)" }}>
                        {ex.response.promptText}
                      </p>
                      <div className="space-y-1">
                        {ex.response.suggestions.map((sug) =>
                          renderFeatureCard(sug, String(ex.id), true),
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <p className="font-mono-data text-xs" style={{ color: "var(--accent-primary)" }}>
                &gt; Searching guide…
              </p>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Ask Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(input);
            }}
            className="flex items-center gap-2 border-t p-3"
            style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-well)" }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Ask a TraceWise product feature question"
              placeholder="Ask about any TraceWise feature…"
              className="min-h-10 flex-1 rounded border px-3 py-1.5 text-xs"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
                color: "var(--fg-primary)",
              }}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send guide question"
              className="btn-primary inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded border px-3 disabled:opacity-40"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
