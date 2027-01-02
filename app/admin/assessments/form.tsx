"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { FileUp, Search, Plus } from "lucide-react";
import { createAssessment } from "./actions";

type Course = { id:string; name:string; module:string; cohort_id:string; cohort_name:string };
type Question = { id:string; course_id:string; stem:string; import_id:string|null; import_source:string|null };
export function AssessmentForm({courses,questions}:{courses:Course[]; questions:Question[]}) {
  const modules=Array.from(new Map(courses.map(c=>[`${c.cohort_id}|${c.module}`,c])).values());
  const [anchor,setAnchor]=useState(modules[0]?.id??"");
  const [course,setCourse]=useState("all");
  const [source,setSource]=useState("all");
  const [selection,setSelection]=useState<"automatic"|"manual">("automatic");
  const [publication,setPublication]=useState<"manual"|"scheduled">("manual");
  const [count,setCount]=useState(10);
  const [selected,setSelected]=useState<string[]>([]);
  const [search,setSearch]=useState("");
  const [state,action,pending]=useActionState(createAssessment,{});
  const group=modules.find(m=>m.id===anchor);
  const groupCourses=courses.filter(c=>c.cohort_id===group?.cohort_id&&c.module===group?.module);
  const groupIds=new Set(groupCourses.filter(c=>course==="all"||c.id===course).map(c=>c.id));
  const bank=questions.filter(q=>groupIds.has(q.course_id));
  const imports=Array.from(new Map(bank.filter(q=>q.import_id).map(q=>[q.import_id!,q.import_source??"Imported question set"])));
  const eligible=bank.filter(q=>source==="all"||q.import_id===source);
  const max=Math.min(100,eligible.length);
  const actual=Math.min(count,max);
  const shown=eligible.filter(q=>q.stem.toLowerCase().includes(search.toLowerCase()));
  function resetSelection(){setSelected([]);setSearch("");}
  function changeModule(id:string){setAnchor(id);setCourse("all");setSource("all");resetSelection();}
  return <form action={action} className="la-create-form">
    <div className="la-form-section"><h3>Assessment details</h3>
      <label>Assessment title<input name="title" placeholder="e.g. Musculoskeletal — Mid-module test" maxLength={160} required /></label>
      <div className="la-form-grid">
        <label>Module<select name="moduleAnchor" value={anchor} onChange={e=>changeModule(e.target.value)} required>{modules.map(m=><option key={m.id} value={m.id}>{m.module}{new Set(courses.map(c=>c.cohort_id)).size>1?` · ${m.cohort_name}`:""}</option>)}</select></label>
        <label>Discipline<select name="course" value={course} onChange={e=>{setCourse(e.target.value);setSource("all");resetSelection();}}><option value="all">All disciplines</option>{groupCourses.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
      </div>
      <div className="la-form-grid"><label>Question source<select name="source" value={source} onChange={e=>{setSource(e.target.value);resetSelection();}}><option value="all">All published questions</option>{imports.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <Link className="la-import-link" href="/admin/question-bank?assessment=1"><FileUp size={18} aria-hidden />Import questions in Question Bank</Link>
      </div>
      <div className="la-form-grid">
        <label>Number of questions<input type="number" name="count" min={1} max={Math.max(1,max)} value={max ? actual : ""} onChange={e=>{setCount(Math.max(1,Number(e.target.value)||1));resetSelection();}} required /></label>
        <label>Question selection<select name="selection" value={selection} onChange={e=>{setSelection(e.target.value as "automatic"|"manual");resetSelection();}}><option value="automatic">Select automatically</option><option value="manual">Choose individual questions</option></select></label>
      </div>
      <p className="la-form-note">{eligible.length} published questions available. {selection==="automatic"?"A fixed random set will be saved for every participant.":`${selected.length} of ${actual} selected.`}</p>
      {selection==="manual" && <div className="la-question-picker"><label className="la-question-search"><Search size={16} aria-hidden/><input type="search" placeholder="Search questions" value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search questions" /></label>
        <div className="la-question-list">{shown.map(q=><label key={q.id} className="la-question-row"><input type="checkbox" name="items" value={q.id} checked={selected.includes(q.id)} disabled={!selected.includes(q.id)&&selected.length>=actual} onChange={e=>setSelected(v=>e.target.checked?[...v,q.id]:v.filter(i=>i!==q.id))}/><span>{q.stem}</span></label>)}
          {!shown.length&&<p>No matching questions.</p>}
        </div>{/* Selected items outside the search list still submit. */}
        {selected.filter(id=>!shown.some(q=>q.id===id)).map(id=><input type="hidden" name="items" value={id} key={id}/>)}
      </div>}
    </div>
    <div className="la-form-section"><h3>Exam rules</h3>
      <div className="la-form-grid la-rules-grid">
        <label>Duration (minutes)<input type="number" name="duration" defaultValue={30} min={1} max={180} required /></label>
        <label>Allowed attempts<input type="number" name="attempts" defaultValue={1} min={1} max={5} required /></label>
        <label>Pass mark (%)<input type="number" name="pass" defaultValue={50} min={0} max={100} required /></label>
      </div>
      <label>Grading system<select name="grading"><option value="standard">Standard (+1 correct, 0 wrong, 0 blank)</option><option value="negative">Negative (+1 correct, −1 wrong, 0 blank)</option></select></label>
    </div>
    <div className="la-form-section"><h3>Publishing</h3>
      <div className="la-radio-grid" role="group" aria-label="Publishing mode">
        <label className={publication==="manual"?"is-selected":""}><input type="radio" name="publication" value="manual" checked={publication==="manual"} onChange={()=>setPublication("manual")}/><span><strong>Manual</strong><small>Publish and close when ready.</small></span></label>
        <label className={publication==="scheduled"?"is-selected":""}><input type="radio" name="publication" value="scheduled" checked={publication==="scheduled"} onChange={()=>setPublication("scheduled")}/><span><strong>Scheduled</strong><small>Open and close automatically.</small></span></label>
      </div>
      {publication==="scheduled"&&<div className="la-form-grid"><label>Opens (Ghana time)<input type="datetime-local" name="opens" required/></label><label>Closes (Ghana time)<input type="datetime-local" name="closes" required/></label></div>}
      <p className="la-form-note">Students can see their results only after you release them.</p>
    </div>
    <div className="la-form-footer">
      {state.error&&<p className="la-error" role="alert">{state.error}</p>}
      {state.saved&&<p className="la-success" role="status">{publication==="scheduled"?"Assessment scheduled.":"Draft saved. Publish it when ready."}</p>}
      <button className="adm-btn-primary" disabled={pending||!actual||(selection==="manual"&&selected.length!==actual)}><Plus size={16} aria-hidden/>{pending?"Saving…":publication==="scheduled"?"Schedule assessment":"Save assessment draft"}</button>
    </div>
  </form>;
}
