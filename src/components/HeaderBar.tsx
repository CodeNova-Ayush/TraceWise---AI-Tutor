"use client";

import { useEffect, useState } from "react";
import { Languages, Moon, Sun } from "lucide-react";
import type { ProviderMode, RunStatus, TutorLanguage } from "@/types/tutoring";

interface HeaderBarProps {
  language: TutorLanguage;
  onLanguageChange: (lang: TutorLanguage) => void;
  status: RunStatus;
  learnerTurns: number;
  maxTurns: number;
  providerMode: ProviderMode;
}

export function HeaderBar({
  language,
  onLanguageChange,
  status,
  learnerTurns,
  maxTurns,
  providerMode,
}: HeaderBarProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta?.getAttribute("content") === "dark") {
      setTheme("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", next);
    }
    try {
      localStorage.setItem("tracewise-theme", next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  return (
    <header
      className="border-b-2"
      style={{
        backgroundColor: "var(--bg-panel)",
        borderColor: "var(--ink-border)",
      }}
    >
      <div className="goa-ribbon" aria-hidden="true" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div
            className="ink-panel-sm flex h-10 w-10 shrink-0 items-center justify-center"
            style={{
              backgroundColor: "var(--accent-gold)",
              color: "#050505",
            }}
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 11H10M14 11H20M12 4V20M7 8L12 4L17 8"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
              />
            </svg>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-display text-2xl leading-none uppercase tracking-wide">
                TraceWise
              </span>
              <span
                className="border-2 px-2 py-0.5 text-xs font-bold font-mono-data uppercase"
                style={{
                  backgroundColor: "var(--bg-card)",
                  color: "var(--fg-primary)",
                  borderColor: "var(--ink-border)",
                }}
              >
                Binary Search · O(log n)
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium" style={{ color: "var(--fg-secondary)" }}>
              Teach the reasoning. Not the answer.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center gap-2 border-2 px-3 py-1.5 text-xs font-bold font-mono-data uppercase tabular-nums"
            style={{
              backgroundColor:
                status === "COMPLETED" ? "var(--accent-emerald)" : "var(--accent-gold)",
              borderColor: "var(--ink-border)",
              color: status === "COMPLETED" ? "var(--accent-emerald-fg)" : "#050505",
            }}
            aria-live="polite"
          >
            <span
              className="h-2 w-2 border border-current"
              style={{
                backgroundColor: status === "COMPLETED" ? "#ffffff" : "#050505",
              }}
              aria-hidden="true"
            />
            <span>
              {status === "COMPLETED"
                ? language === "hi"
                  ? "सत्र पूर्ण"
                  : "Run Completed"
                : language === "hi"
                  ? `प्रयास ${learnerTurns} / ${maxTurns}`
                  : `Turn ${learnerTurns} / ${maxTurns}`}
            </span>
          </div>

          {providerMode === "fallback" && (
            <span
              className="border-2 px-2.5 py-1.5 text-xs font-bold font-mono-data uppercase"
              style={{
                backgroundColor: "var(--accent-amber-soft)",
                borderColor: "var(--ink-border)",
                color: "var(--fg-primary)",
              }}
            >
              Fallback Mode
            </span>
          )}

          <button
            type="button"
            onClick={() => onLanguageChange(language === "en" ? "hi" : "en")}
            className="ink-btn inline-flex min-h-9 cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold font-mono-data uppercase"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--fg-primary)",
            }}
            aria-label={
              language === "en" ? "Switch tutoring language to Hindi" : "Switch tutoring language to English"
            }
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{language === "en" ? "EN / हिं" : "हिं / EN"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="ink-btn inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center px-2.5 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--fg-primary)",
            }}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            aria-pressed={theme === "dark"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
