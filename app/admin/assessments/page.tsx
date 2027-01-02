import Link from "next/link";
import { serverTime } from "../../../lib/mcq-server";
import { CalendarClock, FileUp, Plus, Users, ListChecks, Clock, Target, BarChart3, ChevronDown } from "lucide-react";
import { query } from "../../../lib/db";
import { requireRole } from "../../../lib/session";
import { adminAssessments, assessmentStatus, formatAssessmentTime, isManualAssessment } from "../../../lib/live-assessments";
import { AssessmentForm } from "./form";
import { changeAssessment } from "./actions";
import "../../exam-prep/exam.css";
import "../../live-assessments/live-assessments.css";

export default async function Assessments() {
  const a=await requireRole("admin");
  const scope=[a.cohort_id,a.role==="super_admin"];
  const [courses,questions,items]=await Promise.all([
    query<{id:string;name:string;module:string;cohort_id:string;cohort_name:string}>(
      "SELECT c.id,c.name,c.module,c.cohort_id,co.name AS cohort_name FROM class_courses c JOIN cohorts co ON co.id=c.cohort_id WHERE c.cohort_id=$1 OR $2::boolean ORDER BY co.name,c.module,c.name",scope),
    query<{id:string;course_id:string;stem:string;import_id:string|null;import_source:string|null}>(
      "SELECT r.id,q.course_id,r.stem,q.import_id,i.source AS import_source FROM mcq_questions q JOIN mcq_revisions r ON r.id=q.current_revision LEFT JOIN mcq_imports i ON i.id=q.import_id WHERE (q.cohort_id=$1 OR $2::boolean) AND q.status='published' ORDER BY q.created_at",scope),
    adminAssessments(a),
  ]);
  const now=serverTime();
  const statuses={draft:"Draft",scheduled:"Scheduled",open:"Open",closed:"Closed"};
  return <div className="adm-page la-admin-page la-page">
    <div className="la-page-head"><div><h1>Live Assessments</h1><p>Create online exams, manage access and review participant results.</p></div><Link href="/admin/question-bank?assessment=1" className="adm-btn-secondary la-secondary"><FileUp size={16} aria-hidden/>Question Bank</Link></div>
    <div className="la-summary la-admin-summary">{(["draft","scheduled","open","closed"] as const).map(status=><div key={status} className="la-summary-item"><span>{statuses[status]}</span><strong>{items.filter(({assessment})=>assessmentStatus(assessment,now)===status).length}</strong></div>)}</div>
    <details className="la-create-panel"><summary><span className="la-create-title"><Plus size={21} aria-hidden/><strong>Create assessment</strong></span><ChevronDown size={20} aria-hidden/></summary><AssessmentForm courses={courses} questions={questions}/></details>
    <div className="la-section-head"><h2>Assessments</h2><a href="/admin/assessments/export" download className="la-text-link">Export aggregate CSV</a></div>
    {items.length?<div className="la-grid">{items.map(({assessment:s,counts})=>{
      const status=assessmentStatus(s,now);
      return <article className="la-card" key={s.id}>
        <div className="la-card-top"><span className="la-card-icon"><CalendarClock size={23} aria-hidden/></span><span className={`la-status is-${status}`}>{statuses[status]}</span></div>
        <div><h3>{s.title}</h3><p className="la-module">{s.module} · {s.cohort_name}</p></div>
        <div className="la-rules"><span><ListChecks size={16} aria-hidden/>{s.question_count} questions</span><span><Clock size={16} aria-hidden/>{s.duration_minutes} min</span><span><Target size={16} aria-hidden/>{s.pass_mark}% pass mark</span><span>{s.attempts_allowed} attempt{s.attempts_allowed===1?"":"s"} allowed</span></div>
        <p className="la-marking">{s.grading==="negative"?"Negative marking (+1/−1)":"Standard marking (+1/0)"}</p>
        <div className="la-window">{isManualAssessment(s.closes_at)?<span>Manual publishing</span>:<><span>Opens <strong>{formatAssessmentTime(s.opens_at)} GMT</strong></span><span>Closes <strong>{formatAssessmentTime(s.closes_at)} GMT</strong></span></>}</div>
        <div className="la-result-strip"><Users size={18} aria-hidden/><span>{counts?.participants??0} participants · {counts?.submitted??0} submissions</span></div>
        <div className="la-admin-actions">
          <Link href={`/admin/assessments/${s.id}`} className="adm-btn-primary"><BarChart3 size={16} aria-hidden/>Analytics</Link>
          <form action={changeAssessment} className="la-admin-action-form"><input type="hidden" name="id" value={s.id}/>
            {status==="draft"&&new Date(s.closes_at).getTime()>now&&<button className="la-secondary" name="action" value="publish">Publish assessment</button>}
            {(status==="open"||status==="scheduled")&&<button className="la-secondary" name="action" value="close">Close assessment</button>}
            {status==="closed"&&!s.results_released&&<button className="la-secondary" name="action" value="release">Release results</button>}
            {s.results_released&&<span className="la-status is-open">Results released</span>}
          </form>
        </div>
      </article>;
    })}</div>:<div className="la-empty">No live assessments yet. Create your first assessment above.</div>}
  </div>;
}
