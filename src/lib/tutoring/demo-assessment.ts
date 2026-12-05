import "server-only";
import { PRACTICE_ARRAY, PRACTICE_TARGET } from "./concept-card.public";
import { extractLearnerTraceClaims } from "./deterministic-verifier";
import { readLearnerSteps } from "./learner-steps";
import { CANONICAL_STEPS_EN } from "./reference-solution.server";
import type { AiEvaluationResult } from "./schemas";
import type { CompetencyId, CompetencyStatus, CompetencyEvidence, MisconceptionType, RunState } from "@/types/tutoring";

type Finding = AiEvaluationResult["misconceptions"][number];
type Hints = [string, string];
const guidance: Partial<Record<MisconceptionType, Hints>> = {
  LINEAR_SEARCH: ["Which position lets you rule out a whole part of the sorted array in one inspection?", "Use the midpoint of your current range. Which side can the comparison rule out?"],
  INITIAL_BOUNDARIES: ["Which positions belong to the initial search range?", "Label the first and last indices using the indexing convention in the Concept Card."],
  MID_CALCULATION: ["How did you choose the position to inspect inside the current range?", "Write the two current endpoints into the midpoint formula and round down."],
  MID_VALUE_CONFUSION: ["Which of your numbers names a position, and which names the element stored there?", "Read the element at your chosen index before comparing it with the target."],
  SORTED_ORDER: ["What property of the ordering lets you rule out more than one position?", "Consider what the values on either side of a middle position must satisfy in ascending order."],
  WRONG_DIRECTION: ["Which side could still contain the target after that comparison?", "Write the target and your middle value side by side, then identify the side containing larger values."],
  BOUNDARY_UPDATE: ["Which endpoint must change after the comparison?", "Write the first and last still-possible positions after excluding the inspected middle element."],
  OFF_BY_ONE: ["Should the position you just ruled out remain in your next range?", "Move the changing endpoint one position beyond the inspected midpoint."],
  INDEX_CONFUSION: ["Which part of your conclusion describes a location?", "Label the target's value separately from the zero-based location where you found it."],
  TERMINATION_ERROR: ["What event tells you that this search is finished?", "Check the card's two stopping conditions against the last comparison in your trace."],
  INSPECTION_COUNT: ["What are you counting as a single inspection?", "Mark each occasion when you read a middle element, then count those marks."],
  CONTRADICTORY_REASONING: ["Can you reconcile the two claims in your trace?", "Read the comparisons in order and check that each decision follows from the comparison on its row."],
  INCOMPLETE_TRACE: ["Which part of your reasoning connects the first inspection to your conclusion?", "Write the bounds, midpoint and decision for each inspection, then report the index and your count."],
};

export function assessDemoReasoning(state: RunState, message: string) {
  const turn = state.learnerTurns + 1;
  const steps = readLearnerSteps(message, turn);
  const claims = extractLearnerTraceClaims([message]);
  const evidence = new Map<CompetencyId, CompetencyEvidence>();
  const misconceptions: Finding[] = [];
  const record = (id: CompetencyId, quote: string, summary: string, status: CompetencyStatus = "demonstrated") => {
    if (!quote || !message.includes(quote)) return;
    const previous = evidence.get(id);
    if (previous?.status === "misconceived" || previous?.status === "contradictory") return;
    evidence.set(id, { competencyId: id, status, sourceTurn: turn, learnerQuote: quote.slice(0, 390), summary });
  };
  const error = (type: MisconceptionType, id: CompetencyId, quote: string, description: string) => {
    record(id, quote, description, type === "CONTRADICTORY_REASONING" ? "contradictory" : "misconceived");
    if (!misconceptions.some(m => m.type === type)) misconceptions.push({ type, affectedCompetency: id, description, learnerQuote: quote.slice(0,390) });
  };
  const find = (pattern: RegExp) => message.match(pattern)?.[0];
  const linear = find(/(?:check\w*|scan\w*|read\w*|search\w*)\s+(?:every|each|all)\s+elements?[^.!?\n]{0,45}|one by one|linear search|एक-एक करके/i);
  if (linear && !/\b(?:not|never|instead of|rather than|don't|doesn't)\s+(?:use\s+)?(?:check|scan|linear|one by one)/i.test(message)) {
    error("LINEAR_SEARCH", "MID_CALCULATION", linear, "The explanation uses sequential inspections.");
  }

  const bounds = steps.find(s => s.low !== undefined || s.high !== undefined);
  const boundsQuote = find(/\b(?:low\s*(?:=|is|:)?\s*-?\d+[^.\n]{0,22}high\s*(?:=|is|:)?\s*-?\d+|(?:bounds?|range|indices)\s*0\s*(?:to|-|\.\.)\s*8)/i);
  const low = boundsQuote ? claims.initialLow : bounds?.low ?? (steps.length ? undefined : claims.initialLow);
  const high = boundsQuote ? claims.initialHigh : bounds?.high ?? (steps.length ? undefined : claims.initialHigh);
  if (low !== undefined || high !== undefined) {
    const quote = boundsQuote ?? bounds?.quote ?? find(/\b(?:low|high)\s*(?:=|is|:)?\s*-?\d+/i) ?? "";
    if ((low !== undefined && low !== 0) || (high !== undefined && high !== 8)) error("INITIAL_BOUNDARIES", "INITIAL_BOUNDARIES", quote, "The starting range does not cover the full zero-based array.");
    else record("INITIAL_BOUNDARIES", quote, "Identified the starting search boundaries.", low !== undefined && high !== undefined ? "demonstrated" : "partially_demonstrated");
  }
  const formula = find(/mid\s*=\s*\(?\s*low\s*\+\s*high\s*\)?\s*\/\s*(?!2\b)\d+/i);
  if (formula) error("MID_CALCULATION","MID_CALCULATION",formula,"The stated formula does not take the midpoint of the two bounds.");
  const sorted = find(/(?:ascending|sorted)[^.!?\n]{0,120}(?:larger|smaller|greater|less|left|right|discard|eliminate|half)|(?:discard|eliminate|half)[^.!?\n]{0,100}(?:sorted|ascending)/i);
  if (sorted) record("SORTED_ORDER_REASONING",sorted,"Connected the array's ordering to eliminating a range.");
  const unsorted = find(/(?:does(?:n't| not) need to be sorted|works (?:on|with) (?:an? )?unsorted|sorting is unnecessary)/i);
  if (unsorted) error("SORTED_ORDER","SORTED_ORDER_REASONING",unsorted,"The explanation assumes ordering is unnecessary.");

  const mids = steps.map(s => s.mid);
  for (const [i, step] of steps.entries()) {
    const expected = CANONICAL_STEPS_EN[i];
    const pos = step.mid;
    if (pos === undefined) continue;
    const ordinal = step.iteration !== undefined ? CANONICAL_STEPS_EN[step.iteration - 1] : undefined;
    const want = ordinal ?? (step.low !== undefined && step.high !== undefined ? { mid: Math.floor((step.low + step.high) / 2) } : undefined);
    if ((want && pos !== want.mid) || !CANONICAL_STEPS_EN.some(s => s.mid === pos) || (steps.length >= 3 && expected?.mid !== pos)) {
      error("MID_CALCULATION","MID_CALCULATION",step.quote,"The chosen midpoint does not fit the search range or inspection order.");
    } else record("MID_CALCULATION",step.quote,"Identified a midpoint in the search.",steps.length === 3 ? "demonstrated" : "partially_demonstrated");
    if (step.value !== undefined) {
      if (step.value !== PRACTICE_ARRAY[pos]) error("MID_VALUE_CONFUSION","MID_VALUE",step.quote,"The stated value and index do not correspond in the supplied array.");
      else record("MID_VALUE",step.quote,"Paired a middle index with its array element.",steps.length === 3 ? "demonstrated" : "partially_demonstrated");
    }
    if (step.iteration && ordinal && ((step.low !== undefined && step.low !== ordinal.low) || (step.high !== undefined && step.high !== ordinal.high))) {
      error("BOUNDARY_UPDATE","BOUNDARY_UPDATE",step.quote,"The range on this row does not follow the preceding comparison.");
    }
  }
  const comparisons = [...message.matchAll(/\b(\d+)\s*(==?|>|<)\s*(\d+)\b/g)];
  for (const c of comparisons) {
    const a = Number(c[1]), b = Number(c[3]);
    if (a !== PRACTICE_TARGET && b !== PRACTICE_TARGET) continue;
    if (c[2] === ">" ? a > b : c[2] === "<" ? a < b : a === b) record("TARGET_COMPARISON",c[0],"Compared the middle element with the target.");
    else error("CONTRADICTORY_REASONING","TARGET_COMPARISON",c[0],"The comparison conflicts with the numerical ordering of its operands.");
  }
  const wrongDirection = find(/(?:31\s*>\s*23|23\s*<\s*31|31 is (?:greater|larger) than 23)[^.!?\n]{0,42}(?:(?:go|move|search|keep)\s+(?:the\s+)?left|high\s*=)|(?:31\s*<\s*38|38\s*>\s*31|31 is (?:less|smaller) than 38)[^.!?\n]{0,42}(?:(?:go|move|search|keep)\s+(?:the\s+)?right|low\s*=)/i);
  if (wrongDirection) error("WRONG_DIRECTION","SEARCH_DIRECTION",wrongDirection,"The chosen side conflicts with the stated comparison.");
  const offByOne = find(/\b(?:low|high)\s*=\s*mid\b(?!\s*[-+])|\blow\s*=\s*4\b|\bhigh\s*=\s*6\b/i);
  if (offByOne) error("OFF_BY_ONE","BOUNDARY_UPDATE",offByOne,"The update keeps a position that the comparison already ruled out.");
  const updates = steps.map(s => s.decision ?? "");
  const lowUpdated = /\blow\s*(?:=|to|becomes|:)\s*5\b/i.test(message) || (steps[1]?.low === 5 && steps[1]?.high === 8);
  const highUpdated = /\bhigh\s*(?:=|to|becomes|:)\s*5\b/i.test(message) || (steps[2]?.low === 5 && steps[2]?.high === 5);
  if (lowUpdated || highUpdated) {
    const quote = find(/\b(?:low|high)\s*(?:=|to|becomes|:)\s*5\b/i) ?? steps[1]?.quote ?? "";
    record("BOUNDARY_UPDATE",quote,lowUpdated && highUpdated ? "Updated both endpoints in the trace." : "Updated a search endpoint.",lowUpdated && highUpdated ? "demonstrated" : "partially_demonstrated");
    record("SEARCH_DIRECTION",quote,"Narrowed the range after an inspection.",lowUpdated && highUpdated ? "demonstrated" : "partially_demonstrated");
  }
  const stopError = find(/(?:stop|finish|terminat\w*)\s+(?:as soon as|when|if|once)\s+low\s*(?:==?|equals)\s*high/i);
  if (stopError) error("TERMINATION_ERROR","TERMINATION",stopError,"A one-element range is treated as exhausted before its element is checked.");
  const stop = find(/(?:array\[\d+\]\s*==?\s*31|mid\s*=?\s*5\s*(?:is|holds|gives|\()\s*31)[^.!?\n]{0,40}(?:found|stop|match)|(?:found|stop)\w*[^.!?\n]{0,35}(?:equals|matches)\s+(?:the )?target/i) ?? (updates.some(v => /found/i.test(v)) ? steps.find(s => /found/i.test(s.decision ?? "") && s.value === 31)?.quote : undefined);
  if (stop) record("TERMINATION",stop,"Stopped when the inspected value matched the target.");
  const idx = find(/\b(?:(?:final |at )?index|found at(?: index)?)\s*(?:is|=|:)?\s*(-?\d+)/i);
  const finalIndex = idx ? Number(idx.match(/-?\d+$/)?.[0]) : undefined;
  if (idx && finalIndex !== undefined) {
    if (finalIndex === 5) record("FINAL_INDEX",idx,"Identified the target's zero-based location.");
    else error("INDEX_CONFUSION","FINAL_INDEX",idx,"The reported location does not point to the target.");
  }
  const count = find(/\b(?:inspected|inspections?|checks?|middle elements inspected)\s*(?:=|:|is)?\s*(?:\d+|one|two|three|four|five|six)\b|\b(?:\d+|one|two|three|four|five|six)\s+(?:middle\s+)?(?:elements? inspected|inspections?|checks?|comparisons?|middle elements?|elements? checked)/i);
  if (count) {
    if (claims.inspectionCount === 3) record("INSPECTION_COUNT",count,"Counted the middle elements inspected.");
    else error("INSPECTION_COUNT","INSPECTION_COUNT",count,"The inspection count differs from the number of midpoint checks.");
  }
  const ordered = mids.length === 3 && steps.every((s,i) => s.mid === CANONICAL_STEPS_EN[i].mid && s.value === CANONICAL_STEPS_EN[i].value);
  if (steps.length) record("ITERATION_TRACE",steps[0].quote,ordered ? "Reported the three index/value pairs in inspection order." : "Recorded part of the inspection sequence.",ordered ? "demonstrated" : "partially_demonstrated");
  const prior = new Map(state.evidence.map(e => [e.competencyId,e.status]));
  for (const item of evidence.values()) prior.set(item.competencyId,item.status);
  const required: CompetencyId[] = ["INITIAL_BOUNDARIES","ITERATION_TRACE","BOUNDARY_UPDATE","FINAL_INDEX","INSPECTION_COUNT"];
  const correct = misconceptions.length === 0 && evidence.size > 0 && required.every(id => prior.get(id) === "demonstrated")
    && state.misconceptions.every(m => m.resolvedInTurn || prior.get(m.affectedCompetency) === "demonstrated");
  return { correct, evidence: [...evidence.values()], misconceptions, missingCompetencies: required.filter(id => prior.get(id) !== "demonstrated") };
}

export function demoHint(type: MisconceptionType, level: number, language: RunState["language"]) {
  if (language === "hi") {
    if (type === "LINEAR_SEARCH" || type === "MID_CALCULATION") return level ? "वर्तमान low और high का औसत लेकर पूर्णांक mid निकालें। अब क्या तुलना करेंगे?" : "किस स्थान को जाँचकर आप एक साथ कई स्थानों को हटा सकते हैं?";
    if (type === "INSPECTION_COUNT") return level ? "हर बार जब आपने array[mid] पढ़ा, एक निशान लगाएँ। कुल कितने निशान हैं?" : "आप एक जाँच किसे मान रहे हैं?";
    return level ? "हर जाँच के लिए अपनी सीमाएँ, तुलना और अगला निर्णय लिखें।" : "अपने पहले निर्णय का कारण समझाएँ। कौन-से स्थान अभी संभव हैं?";
  }
  return (guidance[type] ?? guidance.INCOMPLETE_TRACE!)[level ? 1 : 0];
}
