"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import type { AssessmentAttemptReport } from "../../../../lib/live-assessments";

export function ResultsTable({attempts,participants}:{attempts:AssessmentAttemptReport[];participants:AssessmentAttemptReport[]}) {
  const [view,setView]=useState<"best"|"all">("best");
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const rows=(view==="best"?participants:attempts).filter(r=>
    (r.name+" "+r.index).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())&&
    (filter==="all"||(filter==="passed"&&r.passed===true)||(filter==="failed"&&r.passed===false)||(filter==="pending"&&!r.submittedAt)));
  return <section className="la-analytics-panel">
    <div className="la-section-head"><h2>Participant results</h2><span className="la-module">{rows.length} records</span></div>
    <div className="la-table-tools">
      <label className="la-question-search"><Search size={17} aria-hidden/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or index number" aria-label="Search participants"/></label>
      <select value={view} onChange={e=>setView(e.target.value as "best"|"all")} aria-label="Results view"><option value="best">Best attempt per student</option><option value="all">All attempts</option></select>
      <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Result status"><option value="all">All results</option><option value="passed">Passed</option><option value="failed">Below pass mark</option><option value="pending">In progress</option></select>
    </div>
    {rows.length?<div className="la-table-scroll"><table className="la-results-table"><thead><tr><th>Student</th><th>Attempt</th><th>Correct</th><th>Wrong</th><th>Blank</th><th>Score</th><th>Percentage</th><th>Status</th></tr></thead><tbody>
      {rows.map((r)=><tr key={r.ownerId+"-"+r.attempt}><td><strong>{r.name}</strong><small>{r.index}</small></td><td>{r.attempt}</td><td>{r.correct??"—"}</td><td>{r.wrong??"—"}</td><td>{r.unanswered??"—"}</td><td>{r.score===null?"—":`${r.score}/${r.questionCount}`}</td><td>{r.percentage===null?"—":`${r.percentage}%`}</td><td><span className={`la-status is-${r.passed===null?"scheduled":r.passed?"open":"failed"}`}>{r.passed===null?"In progress":r.passed?"Passed":"Below pass mark"}</span></td></tr>)}
    </tbody></table></div>:<div className="la-empty">No matching participant results.</div>}
  </section>;
}
