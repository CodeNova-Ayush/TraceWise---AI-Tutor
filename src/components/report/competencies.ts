import type { CompetencyId, CompetencyStatus, TutorLanguage } from "@/types/tutoring";
import { CONCEPT_CARD_BY_LANG } from "@/lib/tutoring/concept-card.public";

interface ConceptNode {
  name: string;
  prerequisites: CompetencyId[];
  context: (lang: TutorLanguage) => string;
}

const rule = (index: number) => (lang: TutorLanguage) => CONCEPT_CARD_BY_LANG[lang].howItWorks[index].trim().replace(/^• /, "");
const point = (index: number) => (lang: TutorLanguage) => CONCEPT_CARD_BY_LANG[lang].importantPoints[index];

export const conceptNodes: Record<CompetencyId, ConceptNode> = {
  INITIAL_BOUNDARIES: { name: "Initial boundaries", prerequisites: [], context: rule(0) },
  SORTED_ORDER_REASONING: { name: "Sorted order", prerequisites: [], context: point(0) },
  MID_CALCULATION: { name: "Midpoint calculation", prerequisites: ["INITIAL_BOUNDARIES"], context: rule(1) },
  MID_VALUE: { name: "Middle element", prerequisites: ["MID_CALCULATION"], context: rule(2) },
  TARGET_COMPARISON: { name: "Target comparison", prerequisites: ["MID_VALUE"], context: rule(2) },
  SEARCH_DIRECTION: { name: "Search direction", prerequisites: ["SORTED_ORDER_REASONING", "TARGET_COMPARISON"], context: (lang) => [rule(4)(lang),rule(5)(lang)].join(" ") },
  BOUNDARY_UPDATE: { name: "Boundary update", prerequisites: ["SEARCH_DIRECTION"], context: (lang) => [rule(4)(lang),rule(5)(lang)].join(" ") },
  ITERATION_TRACE: { name: "Iteration tracking", prerequisites: ["BOUNDARY_UPDATE"], context: point(2) },
  TERMINATION: { name: "Termination", prerequisites: ["TARGET_COMPARISON", "ITERATION_TRACE"], context: (lang) => [rule(3)(lang),rule(6)(lang)].join(" ") },
  FINAL_INDEX: { name: "Final index", prerequisites: ["TERMINATION"], context: point(1) },
  INSPECTION_COUNT: { name: "Inspection count", prerequisites: ["ITERATION_TRACE"], context: (lang) => CONCEPT_CARD_BY_LANG[lang].requiredChecklist[4] },
};

export const competencyGroups: {name: string; nodes: CompetencyId[]}[] = [
  {name:"Set the range",nodes:["INITIAL_BOUNDARIES","SORTED_ORDER_REASONING"]},
  {name:"Inspect the middle",nodes:["MID_CALCULATION","MID_VALUE","TARGET_COMPARISON"]},
  {name:"Narrow the search",nodes:["SEARCH_DIRECTION","BOUNDARY_UPDATE","ITERATION_TRACE"]},
  {name:"Finish the trace",nodes:["TERMINATION","FINAL_INDEX","INSPECTION_COUNT"]},
];

export const stateNames: Record<CompetencyStatus | "repaired", string> = {
  demonstrated:"Demonstrated", partially_demonstrated:"Partially demonstrated", missing:"Not demonstrated",
  misconceived:"Misconception detected", contradictory:"Contradictory", repaired:"Repaired",
};
