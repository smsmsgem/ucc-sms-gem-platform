import Link from "next/link";
import { serverTime } from "../../lib/mcq-server";
import { CalendarClock, Clock, ListChecks, RotateCcw, Target, ArrowRight, FileCheck, LockKeyhole } from "lucide-react";
import { requireApprovedAccount } from "../../lib/session";
import { studentAssessments, assessmentStatus, formatAssessmentTime, isManualAssessment } from "../../lib/live-assessments";
import { ExamShell } from "../exam-prep/exam-shell";
import { ExamTheme } from "../exam-prep/theme";
import { StartAssessment } from "./start-button";
import { AssessmentRefresh } from "./refresh";
import "../exam-prep/exam.css";
import "./live-assessments.css";

const labels = { open: "Open now", scheduled: "Upcoming", closed: "Closed", draft: "Draft" };
export default async function LiveAssessments() {
  const a = await requireApprovedAccount();
  const items = await studentAssessments(a);
  const now = serverTime();
  return <><ExamTheme /><ExamShell role={a.role} currentSection="live-assessments">
    <AssessmentRefresh />
    <div className="la-page">
      <div className="la-page-head">
        <div><h1>Live Assessments</h1><p>Scheduled exams and results from your instructors.</p></div>
        {(a.role === "admin" || a.role === "super_admin") && <Link className="adm-btn-primary" href="/admin/assessments">Manage assessments</Link>}
      </div>
      <div className="la-summary">
        {(["open","scheduled","closed"] as const).map(status => <div key={status} className="la-summary-item"><span>{labels[status]}</span><strong>{items.filter(({assessment})=>assessmentStatus(assessment,now)===status).length}</strong></div>)}
      </div>
      {(["open","scheduled","closed"] as const).map(status => {
        const group = items.filter(({assessment})=>assessmentStatus(assessment,now)===status);
        return <section key={status} className="la-section" aria-label={labels[status]}>
          <h2>{status === "closed" ? "Past assessments" : labels[status]}</h2>
          {group.length ? <div className="la-grid">{group.map(({assessment:s,attempts})=>{
            const canAttempt=s.cohort_id===a.cohort_id;
            const active=attempts.find(t=>!t.submitted_at);
            const latest=attempts.find(t=>t.submitted_at);
            const remaining=Math.max(0,s.attempts_allowed-attempts.length);
            const manual=isManualAssessment(s.closes_at);
            return <article className="la-card" key={s.id} id={`assessment-${s.id}`}>
              <div className="la-card-top"><div className="la-card-icon"><CalendarClock size={23} aria-hidden /></div><span className={`la-status is-${status}`}>{labels[status]}</span></div>
              <div><h3>{s.title}</h3><p className="la-module">{s.module}{a.role==="super_admin" && ` · ${s.cohort_name}`}</p></div>
              <div className="la-rules"><span><ListChecks size={16} aria-hidden />{s.question_count} questions</span><span><Clock size={16} aria-hidden />{s.duration_minutes} min</span><span><RotateCcw size={16} aria-hidden />{canAttempt ? `${attempts.length}/${s.attempts_allowed} attempts used` : `${s.attempts_allowed} attempts allowed`}</span><span><Target size={16} aria-hidden />{s.pass_mark}% pass mark</span></div>
              <p className="la-marking">{s.grading==="negative"?"Negative marking: +1 correct, −1 wrong, 0 blank":"Standard marking: +1 correct, 0 wrong or blank"}</p>
              {!manual && <div className="la-window"><span>Opens <strong>{formatAssessmentTime(s.opens_at)} GMT</strong></span><span>Closes <strong>{formatAssessmentTime(s.closes_at)} GMT</strong></span></div>}
              {manual && status==="open" && <p className="la-window">Open until your instructor closes it.</p>}
              {latest && <div className="la-result-strip"><FileCheck size={17} aria-hidden /><span>{s.results_released && latest.score !== null ? `Last result: ${latest.score}/${latest.question_count} points` : "Submission recorded · results pending"}</span>
                <Link href={`/exam-prep/${latest.id}`}>{s.results_released?"View result":"View submission"}<ArrowRight size={14} aria-hidden /></Link></div>}
              <div className="la-card-actions">
                {!canAttempt ? <Link href={`/admin/assessments/${s.id}`} className="adm-btn-primary">Manage assessment <ArrowRight size={16} aria-hidden /></Link>
                 : status==="open" && active ? <Link href={`/exam-prep/${active.id}`} className="adm-btn-primary">Resume assessment <ArrowRight size={16} aria-hidden /></Link>
                 : status==="open" && remaining>0 ? <StartAssessment id={s.id} retry={attempts.length>0} />
                 : status==="open" ? <span className="la-disabled"><LockKeyhole size={16} aria-hidden />All attempts used</span>
                 : status==="scheduled" ? <span className="la-disabled"><Clock size={16} aria-hidden />Available at opening time</span>
                 : !latest ? <span className="la-disabled">No submission</span> : null}
              </div>
            </article>;
          })}</div> : <div className="la-empty">{status==="open"?"No assessments open right now.":status==="scheduled"?"No upcoming assessments.":"No past assessments."}</div>}
        </section>;
      })}
    </div>
  </ExamShell></>;
}
