import { z } from "zod";
import { requireRole } from "../../../../../lib/session";
import { assessmentReport } from "../../../../../lib/live-assessments";
import { assessmentPdf } from "../../../../../lib/assessment-pdf";

export const runtime = "nodejs";
export async function GET(_: Request,{params}:{params:Promise<{id:string}>}) {
  const admin=await requireRole("admin");
  const {id}=await params;
  if(!z.uuid().safeParse(id).success)return new Response("Not found",{status:404});
  const report=await assessmentReport(admin,id);
  if(!report)return new Response("Not found",{status:404});
  const pdf=await assessmentPdf(report);
  const name=report.assessment.title.replace(/[^a-zA-Z0-9_-]+/g,"-").slice(0,90)||"assessment";
  return new Response(new Uint8Array(pdf),{headers:{
    "Content-Type":"application/pdf",
    "Content-Disposition":`attachment; filename="${name}-results.pdf"`,
    "Cache-Control":"private, no-store",
  }});
}
