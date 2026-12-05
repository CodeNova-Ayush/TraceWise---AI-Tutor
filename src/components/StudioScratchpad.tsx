"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ArrowUpRight, Pencil, Redo2, Undo2 } from "lucide-react";

type Point = { x: number; y: number };
type Mark =
  | { kind: "pen" | "arrow"; points: Point[] }
  | { kind: "text"; point: Point; text: string };

function location(event: PointerEvent<SVGSVGElement>): Point {
  const svg = event.currentTarget;
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  return { x: Math.round(Math.max(0, Math.min(640, point.x))), y: Math.round(Math.max(0, Math.min(300, point.y))) };
}

function Drawing({ mark }: { mark: Mark }) {
  if (mark.kind === "text") {
    return <text x={mark.point.x} y={mark.point.y} fill="currentColor" fontSize="16">{mark.text}</text>;
  }
  const path = mark.points.map((point, i) => (i ? "L" : "M") + point.x + " " + point.y).join(" ");
  return <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" markerEnd={mark.kind === "arrow" ? "url(#studio-arrowhead)" : undefined} />;
}

export function StudioScratchpad({ onAttach }: { onAttach: (notes: string) => void }) {
  const [history, setHistory] = useState<Mark[][]>([[]]);
  const [cursor, setCursor] = useState(0);
  const [tool, setTool] = useState<"pen" | "arrow">("pen");
  const [draft, setDraft] = useState<Mark | null>(null);
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const drawing = useRef<{ pointerId: number; points: Point[] } | null>(null);
  const marks = history[cursor];

  function commit(next: Mark[]) {
    const revised = [...history.slice(0, cursor + 1), next].slice(-65);
    setHistory(revised);
    setCursor(revised.length - 1);
    setSelected([]);
  }

  function addNote() {
    const text = note.trim();
    if (!text) return;
    const count = marks.filter((mark) => mark.kind === "text").length;
    commit([...marks, { kind: "text", point: { x: 16, y: 28 + (count % 10) * 26 }, text }]);
    setNote("");
  }

  function finish(event: PointerEvent<SVGSVGElement>) {
    if (drawing.current?.pointerId !== event.pointerId) return;
    const points = drawing.current.points;
    const last = location(event);
    commit([...marks, { kind: tool, points: tool === "arrow" ? [points[0], last] : [...points, last] }]);
    drawing.current = null;
    setDraft(null);
  }

  const notes = marks.flatMap((mark, index) => mark.kind === "text" ? [{ index, text: mark.text }] : []);
  return <div className="studio-scratch">
    <p>Sketch a boundary or write a calculation. Only notes you attach go into your explanation.</p>
    <div className="studio-tools" role="group" aria-label="Sketch tools">
      <button type="button" aria-pressed={tool === "pen"} onClick={() => setTool("pen")}><Pencil />Pen</button>
      <button type="button" aria-pressed={tool === "arrow"} onClick={() => setTool("arrow")}><ArrowUpRight />Arrow</button>
      <button type="button" disabled={!cursor} onClick={() => { setSelected([]); setCursor(cursor - 1); }}><Undo2 />Undo</button>
      <button type="button" disabled={cursor === history.length - 1} onClick={() => { setSelected([]); setCursor(cursor + 1); }}><Redo2 />Redo</button>
      <button type="button" disabled={!marks.length} onClick={() => commit([])}>Clear sketch</button>
    </div>
    <svg viewBox="0 0 640 300" className="studio-paper" role="img" aria-label={`Drawing surface with ${marks.length} marks. Use the annotation field below to add text with a keyboard.`}
      onPointerDown={(event) => {
        if (drawing.current || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drawing.current = { pointerId: event.pointerId, points: [location(event)] };
      }}
      onPointerMove={(event) => {
        const active = drawing.current;
        if (!active || active.pointerId !== event.pointerId) return;
        const point = location(event);
        active.points = tool === "arrow" ? [active.points[0], point] : [...active.points, point];
        setDraft({ kind: tool, points: active.points });
      }}
      onPointerUp={finish}
      onPointerCancel={() => { drawing.current = null; setDraft(null); }}>
      <defs><marker id="studio-arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="currentColor" /></marker></defs>
      {marks.map((mark, i) => <Drawing key={i} mark={mark} />)}
      {draft && <Drawing mark={draft} />}
    </svg>
    <label htmlFor="pad-note">Calculation or annotation</label>
    <div className="studio-note-entry"><input id="pad-note" maxLength={160} value={note} onChange={(event) => setNote(event.target.value)} /><button type="button" disabled={!note.trim()} onClick={addNote}>Add note</button></div>
    {!!notes.length && <fieldset className="studio-note-list"><legend>Notes to attach</legend>
      {notes.map((item) => <label key={item.index}><input type="checkbox" checked={selected.includes(item.index)} onChange={(e) => setSelected(e.target.checked ? [...selected, item.index] : selected.filter((index) => index !== item.index))} />{item.text}</label>)}
      <button type="button" disabled={!selected.length} onClick={() => onAttach(notes.filter((item) => selected.includes(item.index)).map((item) => item.text).join("\n"))}>Attach selected notes to explanation</button>
    </fieldset>}
  </div>;
}
