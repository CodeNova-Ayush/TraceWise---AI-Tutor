"use client";

import { Plus, Trash2 } from "lucide-react";

const columns = ["Iteration", "Low", "High", "Mid", "Value", "Comparison", "Decision"] as const;
export const blankRow = () => columns.map(() => "");

export function serializeTable(rows: string[][], finalIndex: string, count: string, notes: string) {
  const filled = rows.filter(row => row.some(cell => cell.trim()));
  const lines = filled.length ? [
    "| " + columns.join(" | ") + " |",
    ...filled.map(row => "| " + row.map(cell => cell.replaceAll("|", " ").trim()).join(" | ") + " |"),
  ] : [];
  if (finalIndex.trim()) lines.push("Final index: " + finalIndex.trim());
  if (count.trim()) lines.push("Middle elements inspected: " + count.trim());
  if (notes.trim()) lines.push(notes.trim());
  return lines.join("\n");
}

interface Props {
  rows: string[][]; setRows: (rows: string[][]) => void;
  finalIndex: string; setFinalIndex: (value: string) => void;
  count: string; setCount: (value: string) => void;
  notes: string; setNotes: (value: string) => void;
  onClear: () => void;
}
export function StudioTraceBuilder({ rows, setRows, finalIndex, setFinalIndex, count, setCount, notes, setNotes, onClear }: Props) {
  return <div className="studio-trace">
    <div className="studio-grid-scroll" tabIndex={0} aria-label="Editable trace table">
      <table><thead><tr>{columns.map(key => <th key={key} scope="col">{key}</th>)}<th scope="col"><span className="sr-only">Remove row</span></th></tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{columns.map((key, j) => <td key={key} data-field={key}>
          <input aria-label={`Iteration ${i+1} ${key.toLowerCase()}`} inputMode={j < 5 ? "numeric" : "text"} value={row[j]} maxLength={j < 5 ? 12 : 180} onChange={event => setRows(rows.map((r, idx) => idx === i ? r.map((v, k) => k === j ? event.target.value : v) : r))}/>
        </td>)}<td><button type="button" aria-label={`Remove row ${i+1}`} onClick={() => setRows(rows.length === 1 ? [blankRow()] : rows.filter((_, idx) => i !== idx))}><Trash2 /></button></td></tr>)}</tbody>
      </table>
    </div>
    <div className="studio-tools"><button type="button" onClick={() => setRows([...rows, blankRow()])}><Plus />Add iteration row</button><button type="button" onClick={onClear}>Clear table</button></div>
    <div className="studio-outcomes"><label>Final index<input inputMode="numeric" value={finalIndex} maxLength={12} onChange={e => setFinalIndex(e.target.value)} /></label>
      <label>Middle elements inspected<input inputMode="numeric" value={count} maxLength={12} onChange={e => setCount(e.target.value)} /></label></div>
    <label>Additional explanation<textarea rows={2} value={notes} maxLength={3000} onChange={e => setNotes(e.target.value)} /></label>
  </div>;
}
