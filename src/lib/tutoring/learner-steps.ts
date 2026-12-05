import type { LearnerTraceStep } from "@/types/tutoring";

const integer = (cell?: string) => cell && /^-?\d+$/.test(cell) ? Number(cell) : undefined;

function tableSteps(message: string, sourceTurn: number): LearnerTraceStep[] {
  const rows: LearnerTraceStep[] = [];
  let columns: string[] = [];
  for (const line of message.split(/\r?\n/)) {
    const quote = line.trim();
    if (!quote.includes("|")) continue;
    const cells = quote.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    if (cells.some(c => /^mid$/i.test(c))) {
      columns = cells.map(c => c.toLowerCase());
      continue;
    }
    if (!columns.length || cells.every(c => /^[-:\s]*$/.test(c))) continue;
    const get = (name: RegExp) => cells[columns.findIndex(c => name.test(c))] || undefined;
    rows.push({ sourceTurn, quote, iteration: integer(get(/^iter/)), low: integer(get(/^low$/)),
      high: integer(get(/^high$/)), mid: integer(get(/^mid$/)),
      value: integer(get(/value|element|array\[mid\]/)), comparison: get(/compar/), decision: get(/decision|update/) });
  }
  return rows;
}

/** Every displayed field is read from a single learner submission; gaps stay empty. */
export function readLearnerSteps(message: string, sourceTurn: number): LearnerTraceStep[] {
  const rows = tableSteps(message, sourceTurn);
  const prose = message.split(/\r?\n/).filter(line => !line.includes("|")).join("\n");
  const anchors = [...prose.matchAll(/\bmid(?:dle)?(?:\s+index)?\s*(?:is|at|=|:)?\s*(-?\d+)\b/gi)];
  if (!anchors.length && !rows.length) {
    for (const match of prose.matchAll(/\barray\[(\d+)\]\s*(?:is|==?|:)\s*(-?\d+)/gi)) {
      rows.push({ sourceTurn, quote: match[0], mid: Number(match[1]), value: Number(match[2]) });
    }
  }
  for (const [index, anchor] of anchors.entries()) {
    const start = anchor.index!;
    const fragment = prose.slice(start, anchors[index + 1]?.index ?? prose.length);
    const value = fragment.match(/^mid(?:dle)?(?:\s+index)?\s*(?:is|at|=|:)?\s*-?\d+\s*(?:\(|(?:is|holds|gives|has(?:\s+value)?)\s+)(-?\d+)/i)
      ?? fragment.match(/\b(?:array\[\d+\]|(?:middle\s+)?value)\s*(?:is|=|:)\s*(-?\d+)/i);
    const comparison = fragment.match(/\b\d+\s*(?:[<>=]{1,2}|is (?:greater|smaller|less) than)\s*\d+\b/i)?.[0];
    const decision = fragment.match(/\b(?:low|high)\s*(?:=|becomes|to|:)\s*(?:mid\s*[+-]\s*1\s*(?:=\s*\d+)?|-?\d+)|\b(?:found|go (?:left|right)|search (?:the )?(?:left|right) half)\b/i)?.[0];
    const prefix = prose.slice(0, start);
    const iteration = prefix.match(/\b(?:iteration|step)\s*(\d+)\s*[:.,]?\s*$/i);
    const low = index === 0 ? prefix.match(/\blow\s*(?:=|is|:)?\s*(-?\d+)/i) : null;
    const high = index === 0 ? prefix.match(/\bhigh\s*(?:=|is|:)?\s*(-?\d+)/i) : null;
    rows.push({ sourceTurn, quote: (index === 0 && (low || high) ? prefix + fragment : fragment).trim(),
      mid: Number(anchor[1]), value: integer(value?.[1]), comparison, decision,
      low: integer(low?.[1]), high: integer(high?.[1]), iteration: integer(iteration?.[1]) });
  }
  return rows;
}
