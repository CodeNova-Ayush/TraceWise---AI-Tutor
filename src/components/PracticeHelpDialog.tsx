"use client";

import { useEffect, useRef } from "react";
import { HelpCircle, X } from "lucide-react";

export function PracticeHelpDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Fallback light-dismiss for browsers without native `closedby="any"` (per Modern Web Guidance)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      return () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }
  }, []);

  const openModal = () => {
    dialogRef.current?.showModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="btn-secondary inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
        aria-label="Session rules and help"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Help</span>
      </button>

      {/* Native modal <dialog> with closedby="any" — no redundant role="dialog" or aria-modal */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="practice-help-title"
        className="m-auto w-[min(92vw,34rem)] rounded-2xl border p-0 text-left shadow-xl"
        style={{
          backgroundColor: "var(--bg-panel)",
          borderColor: "var(--border-subtle)",
          color: "var(--fg-primary)",
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <h2 id="practice-help-title" className="text-base font-semibold">
            How This Practice Session Works
          </h2>
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label="Close help dialog"
              className="btn-secondary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="space-y-4 px-5 py-5 text-sm leading-relaxed" style={{ color: "var(--fg-secondary)" }}>
          <p>
            <strong style={{ color: "var(--fg-primary)" }}>Goal:</strong> Explain every step of how Binary Search locates <code className="font-mono-data">31</code> in the zero-based array. TraceWise checks your reasoning process, not only your final index.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong style={{ color: "var(--fg-primary)" }}>Turns &amp; Hints:</strong> Each run allows up to <code className="font-mono-data">3</code> learner turns and up to <code className="font-mono-data">2</code> progressive hints (capped at <code className="font-mono-data">1</code> hint if a neutral clarification is needed on Turn 1).
            </li>
            <li>
              <strong style={{ color: "var(--fg-primary)" }}>Flexible Input:</strong> Write free-form prose, concise shorthand, math notation, or fill rows in the structured <em>Trace Table</em> tab. Keyboard shortcut: <code className="font-mono-data">Ctrl/Cmd + Enter</code>.
            </li>
            <li>
              <strong style={{ color: "var(--fg-primary)" }}>Carry-Forward Credit:</strong> When asked to refine a specific step, you only need to repair the missing or incorrect reasoning.
            </li>
            <li>
              <strong style={{ color: "var(--fg-primary)" }}>Worked Solution:</strong> Selecting <em>Show Solution</em> ends the active run immediately, reveals the canonical trace and interactive playback, and assigns <em>Getting Started</em>.
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}
