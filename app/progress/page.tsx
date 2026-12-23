import Link from 'next/link';
import { query } from '../../lib/db';
import { requireApprovedAccount } from '../../lib/session';
import { scheduleDate } from '../../lib/schedule';
import { Shell } from '../shell';
import { payExpense, toggleAssignment } from './actions';
import { AttendanceForm, ExpenseForm, ResitForm, ResultForm } from './forms';

export default async function AcademicProgress() {
  const account = await requireApprovedAccount();
  const [assignments,results,attendance,expenses] = await Promise.all([
    query<{ id:string; title:string; date:string; completed:boolean }>(
      `SELECT s.id,s.title,s.event_date::text AS date,a.completed_at IS NOT NULL AS completed
       FROM class_schedule s LEFT JOIN assignment_status a ON a.item_id=s.id AND a.account_id=$2
       WHERE s.cohort_id=$1 AND s.kind='assignment' AND s.archived_at IS NULL ORDER BY s.event_date`,
      [account.cohort_id,account.id]
    ),
    query<{ id:string; title:string; score:string; maximum:string; date:string; resit_date:string | null; resit_score:string | null }>(
      `SELECT id,title,score::text,maximum::text,result_date::text AS date,resit_date::text,resit_score::text
       FROM academic_results WHERE account_id=$1 ORDER BY result_date DESC`,[account.id]
    ),
    query<{ id:string; title:string; date:string; status:string }>(
      'SELECT id,title,session_date::text AS date,status FROM attendance_records WHERE account_id=$1 ORDER BY session_date DESC',[account.id]
    ),
    query<{ id:string; title:string; due_date:string; amount:string; paid:boolean; monthly:boolean }>(
      'SELECT id,title,due_date::text,amount::text,paid,monthly FROM academic_expenses WHERE account_id=$1 ORDER BY paid,due_date',[account.id]
    ),
  ]);
  let earned = 0, possible = 0;
  for (const result of results) {
    earned += Number(result.resit_score ?? result.score);
    possible += Number(result.maximum);
  }
  const attended = attendance.filter(row => row.status==='present'||row.status==='late').length;
  const expected = attendance.filter(row => row.status!=='excused').length;
  return <Shell role={account.role} workspacePage>
    <header className="workspace-banner"><h1>Academic progress</h1><p>Follow coursework, private results, attendance and upcoming expenses.</p></header>
    <div className="workspace-grid">
      <section className="panel"><h2>Class assignments</h2>
        {!assignments.length && <p className="muted">No published assignments for your cohort.</p>}
        {!!assignments.length && <p>{assignments.filter(item => item.completed).length} of {assignments.length} completed</p>}
        <ul className="schedule-list">{assignments.map(item => <li key={item.id}>
          <strong>{item.title}</strong><time dateTime={item.date}>Due {item.date}</time>
          <form action={toggleAssignment}>
            <input type="hidden" name="id" value={item.id} /><input type="hidden" name="completed" value={String(!item.completed)} />
            <button className="secondary" aria-label={`${item.completed ? 'Reopen' : 'Complete'} ${item.title}`}>{item.completed ? 'Reopen' : 'Mark complete'}</button>
          </form>
        </li>)}</ul>
      </section>
      <section className="panel"><h2>Results and resits</h2>
        {possible > 0 && <p>Weighted score from saved results: <strong>{(earned/possible*100).toFixed(1)}%</strong></p>}
        <ul className="planner-entries">{results.map(result => <li key={result.id}>
          <details><summary><strong>{result.title}</strong> · {result.score}/{result.maximum}</summary>
            <p>Result dated {result.date}</p>
            {result.resit_date && <p>Resit {result.resit_date}{result.resit_score && ` · ${result.resit_score}/${result.maximum}`}</p>}
            <ResitForm id={result.id} date={result.resit_date} maximum={result.maximum} />
          </details>
        </li>)}</ul>
        <ResultForm />
      </section>
      <section className="panel"><h2>Attendance</h2>
        {expected > 0 && <p>{attended} of {expected} counted sessions attended</p>}
        <ul className="schedule-list">{attendance.map(row => <li key={row.id}><strong>{row.title}</strong><span className="muted capitalize">{row.date} · {row.status}</span></li>)}</ul>
        <AttendanceForm />
      </section>
      <section className="panel"><h2>Academic finance</h2>
        <ul className="schedule-list">{expenses.map(expense => <li key={expense.id}>
          <strong>{expense.title} · GHS {expense.amount}</strong>
          <span className="muted">{expense.paid ? 'Paid' : expense.due_date < scheduleDate() ? 'Overdue' : 'Due'} {expense.due_date}
            {expense.monthly && ' · Monthly'}</span>
          {!expense.paid && <form action={payExpense}>
            <input type="hidden" name="id" value={expense.id} /><input type="hidden" name="due" value={expense.due_date} />
            <button className="secondary" aria-label={`Record payment for ${expense.title}`}>Record payment</button>
          </form>}
        </li>)}</ul>
        <ExpenseForm />
      </section>
      <section className="panel"><h2>Personal logs</h2>
        <Link className="workspace-inline-link" href="/workspace/practicals">Practical skills log</Link><br />
        <Link className="workspace-inline-link" href="/workspace/goals">Academic goals</Link><br />
        <Link className="workspace-inline-link" href="/workspace/weak-topics">Weak topics</Link><br />
        <Link className="workspace-inline-link" href="/workspace#progress">All personal progress tools</Link>
      </section>
    </div>
  </Shell>;
}
