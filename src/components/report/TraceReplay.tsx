"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { PRACTICE_ARRAY, PRACTICE_TARGET } from "@/lib/tutoring/concept-card.public";
import type { CanonicalSolutionPayload, LearnerTraceStep, TraceStep } from "@/types/tutoring";

const fields = [
  {key:"low", title:"Low"}, {key:"high", title:"High"},
  {key:"mid", title:"Mid"}, {key:"value", title:"Middle value"},
] as const;

type PlaybackStep = LearnerTraceStep | TraceStep;
const inArray = (index: number | undefined): index is number => Number.isInteger(index) && index! >= 0 && index! < PRACTICE_ARRAY.length;

function RangeDiagram({step}: {step: PlaybackStep}) {
  const {low, high, mid} = step;
  const validRange = inArray(low) && inArray(high) && low <= high;
  return <figure className="range-figure" aria-label="Search range with zero-based indices">
    <div className="range-header"><span>Practice array</span><span>Target <b>{PRACTICE_TARGET}</b></span></div>
    <div className="range-track">
      {validRange && <span aria-hidden="true" className="range-band" style={{left:`${100 * low / PRACTICE_ARRAY.length}%`,width:`${100 * (high-low+1) / PRACTICE_ARRAY.length}%`}}/>}
      {PRACTICE_ARRAY.map((value,index) => <div className="range-cell" key={index} data-active={index === mid} data-outside={validRange && (index < low || index > high)}>
        <span className="range-index" aria-label={`Index ${index}`}>{index}</span><strong>{value}</strong>
        <span className="range-pointers">{[low === index && "low", mid === index && "mid", high === index && "high"].filter(Boolean).map(label => <span key={String(label)}>{label}</span>)}</span>
      </div>)}
    </div>
  </figure>;
}

function Playback({steps, canonical, isLearner}: {steps: PlaybackStep[];canonical?: TraceStep[]; isLearner:boolean}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const step = steps[index];
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = index + 1;
      if (next >= steps.length - 1) setPlaying(false);
      if (next < steps.length) setIndex(next);
    }, 2000 / speed);
    return () => window.clearTimeout(timer);
  }, [index, playing, steps.length, speed]);
  function go(to: number) {setPlaying(false); setIndex(to);}
  const ref = canonical?.find(row => row.iteration === step.iteration);
  const differences = ref ? fields.filter(({key}) => step[key] !== undefined && step[key] !== ref[key]) : [];
  const caption = step.iteration === undefined ? `Recorded step ${index + 1}` : `Iteration ${step.iteration}`;
  return <div className="playback">
    <div className="playback-bar">
      <label>Step<select value={index} onChange={event => go(Number(event.target.value))}>{steps.map((s,i) => <option key={i} value={i}>{i+1} of {steps.length}{s.iteration === undefined ? "" : ` · Iteration ${s.iteration}`}</option>)}</select></label>
      <label>Speed<select value={speed} onChange={event => setSpeed(Number(event.target.value))}>{[0.5,1,2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}</select></label>
    </div>
    <RangeDiagram step={step}/>
    <div className="playback-controls">
      <button aria-label="Restart playback" title="Restart playback" onClick={() => go(0)}><RotateCcw size={17}/></button>
      <button aria-label="Previous step" title="Previous step" disabled={index === 0} onClick={() => go(index-1)}><ChevronLeft size={18}/></button>
      <button className="play-button" disabled={steps.length === 1} onClick={() => {if (!playing && index === steps.length-1) setIndex(0); setPlaying(!playing);}}>
        {playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? "Pause" : "Play"}
      </button>
      <button aria-label="Next step" title="Next step" disabled={index === steps.length-1} onClick={() => go(index+1)}><ChevronRight size={18}/></button>
    </div>
    <div aria-live={playing ? "off" : "polite"} className="step-notes">
      <h4>{caption}</h4>
      <dl>{fields.map(({key,title}) => <div key={key}><dt>{title}</dt><dd>{step[key] ?? "Unstated"}</dd></div>)}</dl>
      {"comparison" in step && step.comparison && <p>{step.comparison}</p>}
      {step.decision && <p>{step.decision}</p>}
      {"quote" in step && <div className="report-excerpt"><small>Your words · Turn {step.sourceTurn}</small><blockquote>{step.quote}</blockquote></div>}
      {isLearner && canonical && <div className="trace-comparison"><h5>Compared with the worked solution</h5>
        {!ref ? <p>This step could not be paired with a numbered reference iteration.</p> : differences.length ? <ul>{differences.map(({key,title}) => <li key={key}>{title} was recorded as {step[key]}. The worked solution uses {ref[key]} in iteration {ref.iteration}.</li>)}</ul> : <p>{fields.some(({key}) => step[key] !== undefined) ? "The numerical fields you supplied match this reference iteration." : "There are no recorded numerical fields to compare for this iteration."}</p>}
      </div>}
    </div>
    <div className="trace-table-scroll" tabIndex={0} role="region" aria-label="Trace table">
      <table><caption>{isLearner ? "Your recorded trace" : "Worked trace"}</caption><thead><tr><th scope="col">Iteration</th>{fields.map(f => <th key={f.key} scope="col">{f.title}</th>)}<th scope="col">Decision</th></tr></thead>
      <tbody>{steps.map((s,i) => <tr aria-current={index === i ? "step" : undefined} key={i}><th scope="row">{s.iteration ?? "Unstated"}</th>{fields.map(({key}) => <td key={key}>{s[key] ?? "Unstated"}</td>)}<td>{s.decision ?? "Unstated"}</td></tr>)}</tbody></table>
    </div>
  </div>;
}

export function TraceReplay({learnerSteps,solution}: {learnerSteps: LearnerTraceStep[];solution: CanonicalSolutionPayload | null}) {
  const turnNumbers = [...new Set(learnerSteps.map(step => step.sourceTurn))];
  const [view, setView] = useState(learnerSteps.length ? "learner" : solution ? "solution" : "learner");
  const [turn, setTurn] = useState(turnNumbers.at(-1));
  const learner = view === "learner";
  const steps = learner ? learnerSteps.filter(s => s.sourceTurn === turn) : solution?.steps ?? [];
  return <section className="report-section" aria-labelledby="replay-heading">
    <h3 id="replay-heading">Reasoning replay</h3>
    <p>{learner ? "Replay the steps TraceWise extracted from your own explanation. Unstated fields stay empty." : "Follow the search range through each comparison in the authorized worked solution."}</p>
    <div className="replay-source" role="group" aria-label="Trace source">
      <button type="button" aria-pressed={learner} onClick={() => setView("learner")}>Your reasoning</button>
      {solution && <button type="button" aria-pressed={!learner} onClick={() => setView("solution")}>Worked solution</button>}
    </div>
    {learner && turnNumbers.length > 0 && <label className="turn-filter">Learner attempt<select value={turn} onChange={e => setTurn(Number(e.target.value))}>{turnNumbers.map(n => <option value={n} key={n}>Turn {n}</option>)}</select></label>}
    {steps.length ? <Playback key={learner ? `learner-${turn}` : "solution"} isLearner={learner} steps={steps} canonical={learner ? solution?.steps : undefined}/> : <p className="report-empty">No replayable steps were identified in the submitted reasoning. Your original submissions are available in the session timeline.</p>}
  </section>;
}
