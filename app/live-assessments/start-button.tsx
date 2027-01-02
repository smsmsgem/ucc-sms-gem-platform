"use client";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { startSession } from "../exam-prep/actions";
export function StartAssessment({ id, retry }: { id: string; retry: boolean }) {
  const [state, action, pending] = useActionState(startSession, {});
  return <form action={action} className="la-start-form">
    <input type="hidden" name="assessment" value={id} />
    <button className="adm-btn-primary" disabled={pending}>{pending ? "Opening…" : retry ? "Start another attempt" : "Start assessment"}<ArrowRight size={16} aria-hidden /></button>
    {state.error && <p role="alert" className="la-error">{state.error}</p>}
  </form>;
}
