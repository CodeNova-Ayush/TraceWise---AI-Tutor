"use client";

import { useState } from "react";
import { ArrowRight, Check, Circle, CircleAlert, CircleDashed, GitBranch, RotateCcw } from "lucide-react";
import type { CompetencyId, TutorLanguage, UnderstandingReceiptData } from "@/types/tutoring";
import { competencyGroups, conceptNodes, stateNames } from "./competencies";

export function ReasoningMap({receipt, language}: {receipt: UnderstandingReceiptData; language: TutorLanguage}) {
  const evidence = receipt.competencyEvidence ?? receipt.demonstratedCompetencies;
  const history = receipt.evidenceHistory ?? evidence;
  const issues = receipt.identifiedMisconceptions;
  const [selected, select] = useState<CompetencyId>(issues[0]?.affectedCompetency ?? evidence[0]?.competencyId ?? "INITIAL_BOUNDARIES");
  const node = conceptNodes[selected];
  const selectedIssues = issues.filter(item => item.affectedCompetency === selected);
  const related = (Object.keys(conceptNodes) as CompetencyId[]).filter(id => conceptNodes[id].prerequisites.includes(selected));
  function status(id: CompetencyId) {
    const current = evidence.find(item => item.competencyId === id)?.status;
    if (current === "contradictory") return current;
    if (issues.some(item => item.affectedCompetency === id && !item.resolvedInTurn)) return "misconceived";
    if (issues.some(item => item.affectedCompetency === id && item.resolvedInTurn)) return "repaired";
    return current ?? "missing";
  }
  const snippets = history.filter(item => item.competencyId === selected && item.learnerQuote);
  return <section className="report-section" aria-labelledby="map-heading">
    <h3 id="map-heading">Cognitive Reasoning Map</h3>
    <p>Choose a skill to inspect the evidence from your explanation and see which skills depend on it.</p>
    <div className="map-layout">
      <div className="map-lanes" aria-label="Reasoning skills by stage">
        {competencyGroups.map(group => <div key={group.name} className="map-lane">
          <h4><GitBranch size={15} aria-hidden="true"/>{group.name}</h4>
          <div className="map-branches">{group.nodes.map(id => {
            const state = status(id);
            const Icon = state === "repaired" ? RotateCcw : state === "demonstrated" ? Check : state === "missing" ? Circle : state === "partially_demonstrated" ? CircleDashed : CircleAlert;
            return <button type="button" key={id} className="map-node" data-state={state} aria-pressed={selected === id} onClick={() => select(id)}>
              <Icon size={15} aria-hidden="true"/><span>{conceptNodes[id].name}<small>{stateNames[state]}</small></span>
            </button>;
          })}</div>
        </div>)}
      </div>
      <div className="map-detail" aria-live="polite" aria-atomic="true">
        <h4>{node.name}</h4>
        <span className="map-state">{stateNames[status(selected)]}</span>
        {snippets.map((ev,index) => <div key={index} className="report-excerpt">
          <small>Turn {ev.sourceTurn} · {stateNames[ev.status]}</small>
          <blockquote>{ev.learnerQuote}</blockquote><p>{ev.summary}</p>
        </div>)}
        {selectedIssues.map((issue,index) => <div className="report-excerpt" key={index}>
          <small>Turn {issue.sourceTurn}{issue.resolvedInTurn && ` · Repaired in turn ${issue.resolvedInTurn}`}</small>
          <p>{issue.description}</p>
          {issue.learnerQuote && !snippets.some(ev => ev.learnerQuote === issue.learnerQuote) && <blockquote>{issue.learnerQuote}</blockquote>}
        </div>)}
        {!snippets.length && !selectedIssues.length && <p>TraceWise did not identify direct evidence for this skill in this run.</p>}
        <div className="map-context"><small>From the Concept Card</small><p>{node.context(language)}</p></div>
        {[{title:"Builds on",ids:node.prerequisites},{title:"Supports",ids:related}].filter(group => group.ids.length > 0).map(group => <div key={group.title} className="map-links">
          <small>{group.title}</small>{group.ids.map(id => <button key={id} type="button" onClick={() => select(id)}>{conceptNodes[id].name}<ArrowRight size={14} aria-hidden="true"/></button>)}
        </div>)}
      </div>
    </div>
  </section>;
}
