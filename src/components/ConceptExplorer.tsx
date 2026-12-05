"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { CONCEPT_CARD_BY_LANG } from "@/lib/tutoring/concept-card.public";
import { chapters, useReadingProgress } from "@/lib/tutoring/reading-progress";
import { SiteHeader } from "./SiteHeader";

export function ConceptExplorer() {
  const [low, setLow] = useState(0);
  const [high, setHigh] = useState(11);
  const mid = Math.floor((low + high) / 2);
  const {read,toggle} = useReadingProgress();
  const card = CONCEPT_CARD_BY_LANG.en;
  const sections = [[card.whatIsBinarySearch], card.howItWorks, card.importantPoints];
  return <><SiteHeader/><main id="main-workspace" className="field-page">
    <div className="dashboard-top"><h1 className="field-title">{card.title}</h1><p className="field-intro">{card.learningObjective}</p></div>
    <div className="concept-layout"><div>{chapters.map((chapter,index)=><details className="card-chapter" key={chapter} open={index===0}>
      <summary><h2>{chapter}</h2><ChevronDown size={18}/></summary>
      <div className="chapter-body">{sections[index].map(line=><p key={line}>{line}</p>)}
        <button className="chapter-mark" aria-pressed={read.includes(chapter)} onClick={()=>toggle(chapter)}><Check size={16}/>{read.includes(chapter)?"Marked as read":"Mark section as read"}</button></div>
    </details>)}
    <Link href="/practice" className="field-cta mt-5">Start Practice Exercise <ArrowRight size={18}/></Link></div>
    <section className="interval-study"><h2>Interval notebook</h2><p>Move the boundaries to inspect the midpoint of an abstract range.</p>
      <div className="interval-strip" aria-hidden="true">{Array.from({length:12},(_,i)=><span key={i} data-state={i===mid?"middle":i>=low&&i<=high?"inside":"outside"}>{i}</span>)}</div>
      <label>Low index <output>{low}</output><input type="range" min="0" max={high} value={low} onChange={e=>setLow(Number(e.target.value))}/></label>
      <label>High index <output>{high}</output><input type="range" min={low} max="11" value={high} onChange={e=>setHigh(Number(e.target.value))}/></label>
      <p className="interval-result" aria-live="polite">mid = floor(({low} + {high}) / 2) = <strong>{mid}</strong></p>
    </section></div>
  </main></>
}
