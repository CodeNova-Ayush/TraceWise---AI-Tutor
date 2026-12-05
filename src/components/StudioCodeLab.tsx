"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Code2, Play, RotateCcw, Send, ShieldCheck, XCircle } from "lucide-react";
import { getCodeLabSpec } from "@/lib/dsa/codelab.public";

interface TestResultRow {
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  elapsedMs: number;
  error?: string;
}

interface StudioCodeLabProps {
  problemId: string;
  onAttachCodeToReasoning: (summary: string) => void;
  disabled?: boolean;
}

export function StudioCodeLab({
  problemId,
  onAttachCodeToReasoning,
  disabled = false,
}: StudioCodeLabProps) {
  const spec = getCodeLabSpec(problemId);
  const [code, setCode] = useState(spec.starterCode);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<TestResultRow[] | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);

  useEffect(() => {
    setCode(spec.starterCode);
    setResults(null);
    setWorkerError(null);
  }, [spec.problemId, spec.starterCode]);

  async function runInWorker() {
    if (running || disabled) return;
    setRunning(true);
    setWorkerError(null);
    setResults(null);

    const workerScript = `
      self.fetch = undefined;
      self.XMLHttpRequest = undefined;
      self.WebSocket = undefined;
      self.importScripts = undefined;
      self.onmessage = function(e) {
        const { source, fnName, testCases } = e.data;
        const out = [];
        try {
          const factory = new Function(source + "\\nreturn typeof " + fnName + " === 'function' ? " + fnName + " : null;");
          const fn = factory();
          if (typeof fn !== "function") {
            self.postMessage({ fatal: "Define function " + fnName + "(...) to run tests." });
            return;
          }
          for (const tc of testCases) {
            const t0 = performance.now();
            try {
              const argsClone = JSON.parse(JSON.stringify(tc.args));
              const actual = fn.apply(null, argsClone);
              const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
              const passed = JSON.stringify(actual) === JSON.stringify(tc.expected);
              out.push({
                label: tc.label,
                passed,
                expected: JSON.stringify(tc.expected),
                actual: JSON.stringify(actual),
                elapsedMs,
              });
            } catch (err) {
              out.push({
                label: tc.label,
                passed: false,
                expected: JSON.stringify(tc.expected),
                actual: "Error",
                elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
                error: err && err.message ? err.message : String(err),
              });
            }
          }
          self.postMessage({ results: out });
        } catch (err) {
          self.postMessage({ fatal: err && err.message ? err.message : String(err) });
        }
      };
    `;

    let url: string | null = null;
    let worker: Worker | null = null;
    try {
      const blob = new Blob([workerScript], { type: "application/javascript" });
      url = URL.createObjectURL(blob);
      worker = new Worker(url);

      const outcome = await new Promise<{ results?: TestResultRow[]; fatal?: string }>((resolve) => {
        const timer = window.setTimeout(() => {
          worker?.terminate();
          resolve({ fatal: "Execution timed out (350ms limit — check for infinite loops)." });
        }, 350);

        worker!.onmessage = (ev) => {
          window.clearTimeout(timer);
          resolve(ev.data as { results?: TestResultRow[]; fatal?: string });
        };
        worker!.onerror = (ev) => {
          window.clearTimeout(timer);
          resolve({ fatal: ev.message || "Sandbox execution error." });
        };
        worker!.postMessage({
          source: code,
          fnName: spec.functionName,
          testCases: spec.testCases,
        });
      });

      if (outcome.fatal) {
        setWorkerError(outcome.fatal);
      } else {
        setResults(outcome.results ?? []);
      }
    } catch {
      setWorkerError("Browser Web Worker sandbox unavailable in this environment.");
    } finally {
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      setRunning(false);
    }
  }

  function handleAttach() {
    const summaryLines = [
      `Code implementation (${spec.functionName}):`,
      "```js",
      code.trim(),
      "```",
    ];
    if (results && results.length > 0) {
      summaryLines.push(
        `Sandbox test run: ${results.filter((r) => r.passed).length}/${results.length} passed (${results
          .map((r) => `${r.label}: ${r.passed ? "PASS" : `got ${r.actual}`}`)
          .join("; ")}).`,
      );
    }
    onAttachCodeToReasoning(summaryLines.join("\n"));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono-data" style={{ color: "var(--accent-primary)" }}>
          <Code2 className="h-4 w-4" aria-hidden="true" />
          <span>SANDBOX WORKER // fn {spec.functionName}()</span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-mono-data" style={{ color: "var(--fg-secondary)" }}>
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Isolated Web Worker · No Server Exec
        </span>
      </div>

      <label htmlFor="codelab-editor" className="sr-only">
        JavaScript sandbox implementation
      </label>
      <textarea
        id="codelab-editor"
        rows={9}
        spellCheck={false}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="w-full rounded border p-3 font-mono-data text-sm leading-relaxed"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-strong)",
          color: "var(--fg-primary)",
        }}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void runInWorker()}
          disabled={running || disabled}
          className="btn-primary inline-flex min-h-10 items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold font-mono-data uppercase"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{running ? "Running..." : "Run Sample Tests"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCode(spec.starterCode);
            setResults(null);
            setWorkerError(null);
          }}
          className="btn-secondary inline-flex min-h-10 items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold font-mono-data uppercase"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Code</span>
        </button>

        <button
          type="button"
          onClick={handleAttach}
          className="btn-secondary inline-flex min-h-10 items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold font-mono-data uppercase"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Send to AI Reasoning</span>
        </button>
      </div>

      {workerError && (
        <p role="alert" className="rounded border px-3 py-2 text-xs font-mono-data" style={{ borderColor: "var(--accent-red)", color: "var(--accent-red)", backgroundColor: "var(--accent-red-soft)" }}>
          {workerError}
        </p>
      )}

      {results && (
        <div className="space-y-1.5 rounded border p-3" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--bg-well)" }}>
          <p className="text-xs font-bold font-mono-data uppercase" style={{ color: "var(--fg-primary)" }}>
            Test Results ({results.filter((r) => r.passed).length}/{results.length} Passed)
          </p>
          {results.map((r) => (
            <div key={r.label} className="flex flex-wrap items-center justify-between gap-2 border-t pt-1.5 text-xs font-mono-data" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="flex items-center gap-1.5 font-semibold" style={{ color: r.passed ? "var(--accent-primary)" : "var(--accent-red)" }}>
                {r.passed ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                {r.label}
              </span>
              <span style={{ color: "var(--fg-secondary)" }}>
                expected={r.expected} · got={r.actual} ({r.elapsedMs}ms)
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
