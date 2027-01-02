import PDFDocument from "pdfkit";
import { join } from "node:path";
import { formatAssessmentTime, type AssessmentReport } from "./live-assessments";

// The bundled OFL Lato fonts include extended Latin names and avoid a runtime
// dependency on browser printing or external font requests.
const regular = join(process.cwd(),"assets/report-fonts/Lato-Regular.ttf");
const bold = join(process.cwd(),"assets/report-fonts/Lato-Bold.ttf");

export async function assessmentPdf(report: AssessmentReport): Promise<Buffer> {
  const doc = new PDFDocument({size:"A4", layout:"landscape", margin:36, bufferPages:true, info:{Title:report.assessment.title, Author:"UCC SMS GEM"}});
  const chunks:Buffer[]=[];
  const finished=new Promise<Buffer>((resolve,reject)=>{
    doc.on("data",(b:Buffer)=>chunks.push(b));
    doc.on("end",()=>resolve(Buffer.concat(chunks)));
    doc.on("error",reject);
  });
  doc.registerFont("Report",regular).registerFont("ReportBold",bold);
  const {assessment:s,stats,attempts}=report;
  const left=36;
  const right=doc.page.width-36;
  const width=right-left;
  const bottom=()=>doc.page.height-52;
  const muted="#546572", ink="#142b38", teal="#086e68";
  const pct=(v:number|null)=>v===null?"N/A":`${v}%`;
  function header(first:boolean){
    doc.fillColor(teal).font("ReportBold").fontSize(11).text("UCC SMS GEM  /  LIVE ASSESSMENTS",left,32);
    doc.fillColor(ink).font("ReportBold").fontSize(first?22:16).text(s.title,left,54,{width});
    doc.fillColor(muted).font("Report").fontSize(10).text(`${s.module} | ${s.cohort_name} | ${s.question_count} questions | Pass mark ${s.pass_mark}% | ${s.grading} marking`,left,doc.y+4,{width});
    doc.fontSize(9).text(`Generated ${formatAssessmentTime(new Date())} GMT · Confidential administrator report`,left,doc.y+3,{width});
    return doc.y+16;
  }
  let y=header(true);
  const metrics=[
    ["Participants",String(stats.participants)],["Submitted attempts",String(stats.submitted)],["Average best score",pct(stats.mean)],
    ["Pass rate",pct(stats.passRate)],["Passed",String(stats.passed)],["Below pass mark",String(stats.failed)],
  ];
  const metricW=(width-5*7)/6;
  metrics.forEach(([label,value],i)=>{
    const x=left+i*(metricW+7);
    doc.roundedRect(x,y,metricW,59,5).fill("#edf5f5");
    doc.fillColor(muted).font("Report").fontSize(9).text(label,x+9,y+11,{width:metricW-18});
    doc.fillColor(ink).font("ReportBold").fontSize(18).text(value,x+9,y+28,{width:metricW-18});
  });
  y+=72;
  doc.fillColor(muted).font("Report").fontSize(10).text(`Best submitted attempt per student: median ${pct(stats.median)}, highest ${pct(stats.highest)}, lowest ${pct(stats.lowest)}. ${stats.submittedParticipants} students submitted; incomplete attempts are excluded from the score statistics.`,left,y,{width});
  y=doc.y+15;
  const columns=[["Student / index",194],["Try",39],["Correct",53],["Wrong",50],["Blank",49],["Score",60],["Percent",66],["Status",104],["Submitted (GMT)",width-615]] as [string,number][];
  // All columns use the same table geometry on continuation pages.
  function tableHeader(at:number){
    doc.rect(left,at,width,25).fill(teal);
    let x=left;
    for(const [label,w] of columns){doc.fillColor("#ffffff").font("ReportBold").fontSize(9).text(label,x+6,at+7,{width:w-12,ellipsis:true,lineBreak:false});x+=w;}
    return at+25;
  }
  doc.fillColor(ink).font("ReportBold").fontSize(13).text("All participant attempts",left,y);
  y=tableHeader(doc.y+8);
  if(!attempts.length){doc.fillColor(muted).font("Report").fontSize(11).text("No attempts recorded.",left,y+12);}
  for(const [i,r] of attempts.entries()){
    const name=`${r.name}\n${r.index}`;
    const values=[name,String(r.attempt),String(r.correct??"—"),String(r.wrong??"—"),String(r.unanswered??"—"),r.score===null?"—":`${r.score}/${r.questionCount}`,pct(r.percentage),r.passed===null?"In progress":r.passed?"Passed":"Below pass mark",r.submittedAt?formatAssessmentTime(r.submittedAt):"—"];
    doc.font("Report").fontSize(9);
    const h=Math.max(34,...values.map((value,j)=>doc.heightOfString(value,{width:columns[j][1]-12})+14));
    if(y+h>bottom()){doc.addPage();y=tableHeader(header(false));}
    if(i%2===0)doc.rect(left,y,width,h).fill("#f3f6f7");
    let x=left;
    for(const [j,value] of values.entries()){
      doc.fillColor(j===7&&r.passed===false?"#a52727":ink).font("Report").fontSize(9).text(value,x+6,y+7,{width:columns[j][1]-12});
      x+=columns[j][1];
    }
    y+=h;
  }
  const range=doc.bufferedPageRange();
  for(let n=range.start;n<range.start+range.count;n++){
    doc.switchToPage(n);
    doc.fillColor(muted).font("Report").fontSize(9).text(`Page ${n+1} of ${range.count}`,left,doc.page.height-35,{width,align:"right",lineBreak:false});
  }
  doc.end();
  return finished;
}
