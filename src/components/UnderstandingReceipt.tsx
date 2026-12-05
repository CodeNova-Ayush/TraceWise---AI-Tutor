"use client";

import { useState } from "react";
import { ArrowUpRight, CircleCheck, GitBranch, History, Play, RotateCcw, ScanLine } from "lucide-react";
import type {
  CanonicalSolutionPayload, InterventionKind, PublicRunSnapshot, TutorLanguage, UnderstandingReceiptData,
} from "@/types/tutoring";
import { ReasoningMap } from "./report/ReasoningMap";
import { TraceReplay } from "./report/TraceReplay";
import { conceptNodes } from "./report/competencies";
import "./report/report.css";

interface UnderstandingReceiptProps {
  receipt: UnderstandingReceiptData;
  workedSolution: CanonicalSolutionPayload | null;
  turns?: PublicRunSnapshot["turns"];
  language: TutorLanguage;
  onStartNewRun: () => void | Promise<void>;
  isResetting: boolean;
}

const views = [
  {id:"map",label:"Reasoning map",icon:GitBranch},
  {id:"repair",label:"Repair history",icon:ScanLine},
  {id:"replay",label:"Trace replay",icon:Play},
  {id:"timeline",label:"Session timeline",icon:History},
] as const;
type ViewId = (typeof views)[number]["id"];

const interventionNames: Record<InterventionKind,string> = {
  NEUTRAL_CLARIFICATION:"Neutral clarification", HINT_1:"First hint", HINT_2:"Second hint",
  REDIRECT:"Redirect to the exercise", CORRECT_COMPLETION:"Completed independently",
  REVEAL_SOLUTION:"Worked solution revealed", REDIRECT_AND_REVEAL_SOLUTION:"Redirect and worked solution",
};
const confidenceLabels = {unsure:"Not sure yet", somewhat:"Somewhat confident", quite:"Quite confident"} as const;

function RepairHistory({receipt}: {receipt:UnderstandingReceiptData}) {
  const repairs = receipt.repairs ?? (receipt.reasoningRepair ? [receipt.reasoningRepair] : []);
  const open = receipt.identifiedMisconceptions.filter(item => !item.resolvedInTurn);
  return <section className="report-section" aria-labelledby="repair-heading">
    <h3 id="repair-heading">Misconception repair history</h3>
    <p>Earlier and later statements appear together when a correction was identified.</p>
    {!repairs.length && <p className="report-empty">No before-and-after misconception repair was needed in this run.</p>}
    {repairs.map((repair,i) => <article className="repair-pair" key={i}>
      <div><h4>Initial reasoning · Turn {repair.initialTurn}</h4><blockquote>{repair.initialQuote}</blockquote><p>{repair.initialMisconception}</p></div>
      <div><h4>Revised reasoning · Turn {repair.correctedTurn}</h4><blockquote>{repair.correctedQuote}</blockquote><p>{repair.correctedReasoning}</p></div>
    </article>)}
    {open.length > 0 && <div className="open-issues"><h4>Unresolved in this run</h4>
      {open.map((item,i) => <article key={i}><small>Turn {item.sourceTurn} · {conceptNodes[item.affectedCompetency].name}</small><p>{item.description}</p>{item.learnerQuote && <blockquote>{item.learnerQuote}</blockquote>}</article>)}
    </div>}
    {receipt.remainingGap && <p className="remaining-gap"><strong>Remaining gap</strong> {receipt.remainingGap}</p>}
  </section>;
}

function SessionTimeline({receipt,turns}: {receipt:UnderstandingReceiptData;turns:PublicRunSnapshot["turns"]}) {
  return <section className="report-section" aria-labelledby="timeline-heading">
    <h3 id="timeline-heading">Session timeline</h3>
    <ol className="report-timeline">{turns.map(turn => {
      const evidence = (receipt.evidenceHistory ?? receipt.demonstratedCompetencies).filter(e => e.sourceTurn === turn.turnNumber && e.learnerQuote);
      const issues = receipt.identifiedMisconceptions.filter(m => m.sourceTurn === turn.turnNumber);
      const repaired = receipt.identifiedMisconceptions.filter(m => m.resolvedInTurn === turn.turnNumber);
      return <li key={turn.turnNumber}>
        <h4>Turn {turn.turnNumber}</h4>
        <blockquote>{turn.learnerMessage.trim() || "Empty submission"}</blockquote>
        {turn.confidence && <div className="confidence-note"><strong>Confidence reflection</strong><p>You selected “{confidenceLabels[turn.confidence]}”. {turn.confidence === "quite" && issues.length > 0 ? `In the same submission, TraceWise detected a misconception (${issues[0].description}).` : evidence.length ? evidence[0].summary : issues.length ? issues[0].description : "TraceWise recorded no specific competency evidence in this submission."}</p></div>}
        <strong>{interventionNames[turn.intervention]}</strong>
        <p>{turn.tutorMessage}</p>
        {repaired.map((m,i) => <p key={i} className="timeline-repair">Repair recorded · {conceptNodes[m.affectedCompetency].name}</p>)}
      </li>;
    })}<li><h4>Run complete</h4><p>{receipt.solutionRequired ? "The worked solution became available." : "The run ended with your own reasoning."}</p></li></ol>
  </section>;
}

export function UnderstandingReceipt({receipt, workedSolution, turns = [], language, onStartNewRun, isResetting}: UnderstandingReceiptProps) {
  const authorizedSolution = receipt.solutionRequired ? workedSolution : null;
  const [view, selectView] = useState<ViewId>(authorizedSolution ? "replay" : "map");
  return <section className="understanding-report" aria-labelledby="receipt-heading">
    <header className="report-masthead">
      <div className="report-title-row"><h2 id="receipt-heading">{language === "hi" ? "समझ रिपोर्ट" : "Understanding Report"}</h2>
        <button type="button" className="report-reset" disabled={isResetting} onClick={onStartNewRun}><RotateCcw size={16}/>{isResetting ? "Starting…" : "Start New Run"}</button></div>
      <div className="report-outcome">
        <div><span className="report-outcome-label"><CircleCheck size={18}/>{receipt.understandingLabel}</span><p>{receipt.labelRationale}</p></div>
        <div className="report-recommendation"><h3><ArrowUpRight size={18}/>Your next step</h3><p>{receipt.nextStepRecommendation}</p></div>
      </div>
      <dl className="report-facts">{[
        ["Learner turns",`${receipt.turnsUsed} / 3`],["Hints received",String(receipt.hintsUsed)],
        ["Clarification",receipt.clarificationUsed ? "Used once" : "Unused"],["Worked solution",receipt.solutionRequired ? "Revealed" : "Unopened"],
      ].map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </header>
    <div className="report-switcher" role="group" aria-label="Report views">{views.map(({id,label,icon:Icon}) => <button type="button" key={id} aria-pressed={id === view} aria-controls="report-view" onClick={() => selectView(id)}><Icon size={17}/>{label}</button>)}</div>
    <div id="report-view">
      {view === "map" && <ReasoningMap receipt={receipt} language={language}/>}
      {view === "repair" && <RepairHistory receipt={receipt}/>}
      {view === "replay" && <TraceReplay learnerSteps={receipt.learnerSteps ?? []} solution={authorizedSolution}/>}
      {view === "timeline" && <SessionTimeline receipt={receipt} turns={turns}/>}
    </div>
  </section>;
}
