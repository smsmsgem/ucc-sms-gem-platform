import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ArrowLeft, Download, Users, Target, BarChart3, FileCheck } from "lucide-react";
import { requireRole } from "../../../../lib/session";
import { assessmentReport, assessmentStatus, formatAssessmentTime } from "../../../../lib/live-assessments";
import "../../../live-assessments/live-assessments.css";
import "../../../exam-prep/exam.css";
import { changeAssessment } from "../actions";
import { ResultsTable } from "./results-table";

export default async function AssessmentAnalytics({params}:{params:Promise<{id:string}>}) {
  const a=await requireRole("admin");
  const {id}=await params;
  if(!z.uuid().safeParse(id).success)notFound();
  const report=await assessmentReport(a,id);
  if(!report)notFound();
  const {assessment:s,stats,attempts,participants}=report;
  const status=assessmentStatus(s);
  const pct=(v:number|null)=>v===null?"—":`${v}%`;
  return <div className="adm-page la-page la-admin-page">
    <Link href="/admin/assessments" className="ex-back-btn"><ArrowLeft size={17} aria-hidden/>Live Assessments</Link>
    <div className="la-page-head">
      <div><p className="la-module">{s.module} · {s.cohort_name}</p><h1>{s.title}</h1><p>{s.question_count} questions · {s.pass_mark}% pass mark · {s.grading} marking</p></div>
      <a className="adm-btn-primary" href={`/admin/assessments/${id}/pdf`}><Download size={17} aria-hidden/>Export PDF</a>
    </div>
    <div className="la-report-metrics">
      {[
        {label:"Participants",value:stats.participants,icon:Users,detail:`${stats.submittedParticipants} student${stats.submittedParticipants===1?"":"s"} submitted`},
        {label:"Submissions",value:stats.submitted,icon:FileCheck,detail:`${attempts.length} attempts started`},
        {label:"Average score",value:pct(stats.mean),icon:BarChart3,detail:`Median ${pct(stats.median)}`},
        {label:"Pass rate",value:pct(stats.passRate),icon:Target,detail:`${stats.passed} passed · ${stats.failed} below pass mark`},
      ].map(({label,value,icon:Icon,detail})=><div className="la-summary-item la-metric" key={label}><Icon size={19} aria-hidden/><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>)}
    </div>
    <section className="la-analytics-panel">
      <div className="la-section-head"><h2>Score distribution</h2><span className="la-module">Best submitted attempt per student</span></div>
      <div className="la-score-range"><div><span>Highest</span><strong>{pct(stats.highest)}</strong></div><div><span>Lowest</span><strong>{pct(stats.lowest)}</strong></div><div><span>Passed</span><strong>{stats.passed}</strong></div><div><span>Below pass mark</span><strong>{stats.failed}</strong></div></div>
      {stats.submittedParticipants!==0&&<div className="la-distribution"><div className="la-dist-bar" role="img" aria-label={`${stats.passed} passed, ${stats.failed} below pass mark`}><span style={{width:`${stats.passRate}%`}}/><span style={{width:`${100-(stats.passRate??0)}%`}}/></div><div className="la-dist-labels"><span>{stats.passed} passed</span><span>{stats.failed} below pass mark</span></div></div>}
    </section>
    <ResultsTable attempts={attempts} participants={participants} />
    <section className="la-analytics-panel la-release-panel">
      <div><h2>Results access</h2><p>{s.results_released?"Results are available to students.":status==="closed"?"Release results when you are ready for students to view their scores.":"Scores are visible to authorized administrators only. Close the assessment before releasing them."}</p></div>
      {status==="closed"&&!s.results_released&&<form action={changeAssessment}><input type="hidden" name="id" value={id}/><button className="adm-btn-primary" name="action" value="release">Release results</button></form>}
      {s.results_released&&<span className="la-status is-open">Released</span>}
      <small>Generated {formatAssessmentTime(new Date())} GMT</small>
    </section>
  </div>;
}
