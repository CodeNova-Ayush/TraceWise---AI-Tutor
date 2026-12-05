"use client";

import { useEffect, useState } from "react";
import { Film, Pause, Play, RotateCcw } from "lucide-react";
import type { ConceptReelFrame } from "@/lib/dsa/problems.public";

interface AnimatedConceptReelProps {
  title: string;
  frames: ConceptReelFrame[];
}

export function AnimatedConceptReel({ title, frames }: AnimatedConceptReelProps) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setFrameIdx(0);
    setPlaying(false);
  }, [title]);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const t = window.setInterval(() => {
      setFrameIdx((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1800);
    return () => window.clearInterval(t);
  }, [playing, frames.length]);

  const current = frames[Math.min(frameIdx, Math.max(0, frames.length - 1))];
  if (!current) return null;

  return (
    <div
      className="rounded border p-4"
      style={{
        backgroundColor: "var(--bg-panel)",
        borderColor: "var(--border-strong)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
          <Film className="h-4 w-4" aria-hidden="true" />
          <span>Animated Concept Walkthrough · {title}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="btn-primary inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Watch Motion</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrameIdx(0);
            }}
            className="btn-secondary inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg"
            aria-label="Restart concept walkthrough"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="mt-3 border-t pt-3 transition-all duration-300"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <p className="text-xs font-semibold font-mono-data" style={{ color: "var(--accent-primary)" }}>
          {current.frameTitle}
        </p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--fg-primary)" }}>
          {current.caption}
        </p>
        <div
          className="mt-2.5 rounded-md px-3 py-2 text-center text-xs font-semibold font-mono-data"
          style={{
            backgroundColor: "var(--accent-primary-soft)",
            color: "var(--accent-primary)",
          }}
        >
          {current.visualCue}
        </div>
      </div>

      {/* Frame Switcher Dots */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {frames.map((f, i) => (
          <button
            key={f.frameTitle}
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrameIdx(i);
            }}
            className="cursor-pointer rounded px-2 py-1 text-xs font-mono-data font-semibold transition-colors"
            style={{
              backgroundColor: i === frameIdx ? "var(--accent-primary)" : "var(--bg-panel)",
              color: i === frameIdx ? "var(--accent-primary-fg)" : "var(--fg-secondary)",
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
