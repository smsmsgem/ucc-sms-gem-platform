import { expect, test, type Page } from "@playwright/test";
import { PDFParse } from "pdf-parse";
import { assessmentStatus, MANUAL_CLOSE } from "../lib/live-assessments";

async function login(page:Page,index:string){
  page.setDefaultTimeout(12000);
  await page.goto("/login");
  await page.getByLabel("Index number").fill(index);
  await page.getByLabel("Password",{exact:true}).fill("Fictional classroom only!");
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page).toHaveURL(/\/planner$/);
}

async function create(page:Page,title:string,publication:"Manual"|"Scheduled",opens?:string,closes?:string,manualQuestions=false,source?:string){
  const create=page.locator(".la-create-panel");
  if((await create.getAttribute("open"))===null)await create.locator("summary").click();
  await create.getByLabel("Assessment title").fill(title);
  await create.getByRole("combobox",{name:"Module",exact:true}).selectOption({label:"Molecular"});
  if(source)await create.getByRole("combobox",{name:"Question source",exact:true}).selectOption({label:source});
  await create.getByLabel("Number of questions",{exact:true}).fill("2");
  await create.getByLabel("Allowed attempts").fill("2");
  await create.getByLabel("Duration (minutes)").fill("5");
  await create.getByLabel("Pass mark (%)").fill("50");
  await create.getByRole("combobox",{name:"Grading system",exact:true}).selectOption("negative");
  if(manualQuestions){
    await create.getByRole("combobox",{name:"Question selection",exact:true}).selectOption("manual");
    const checks=create.locator(".la-question-list input");
    await checks.nth(0).check();
    await checks.nth(1).check();
  }
  await create.getByRole("radio",{name:publication,exact:false}).check();
  if(publication==="Scheduled"){
    await create.getByLabel("Opens (Ghana time)").fill(opens!);
    await create.getByLabel("Closes (Ghana time)").fill(closes!);
  }
  await create.getByRole("button",{name:publication==="Manual"?"Save assessment draft":"Schedule assessment",exact:true}).click();
  await expect(create.getByRole("status")).toContainText(publication==="Manual"?"Draft saved":"Assessment scheduled");
  await expect(page.locator(".la-card").filter({has:page.getByRole("heading",{name:title,exact:true})})).toBeVisible();
}

test("live assessments appear on the dashboard and menu when published, including super-admin monitoring", async ({page,browser,request})=>{
  test.setTimeout(120000);
  const title="Fictional dashboard visibility";
  await login(page,"DEMO-ADMIN");
  await page.goto("/exam-prep");
  await expect(page.getByText("Molecular",{exact:true}).first()).toBeVisible();
  await page.goto("/admin/assessments");
  await create(page,title,"Manual");
  const adminCard=page.locator(".la-card").filter({has:page.getByRole("heading",{name:title,exact:true})});

  const student=await browser.newPage({viewport:{width:390,height:844}});
  const menu=await browser.newPage();
  const supervisor=await browser.newPage();
  const other=await browser.newPage();
  try {
    await login(student,"DEMO-PBL");
    await login(menu,"DEMO-PBL");
    await menu.goto("/live-assessments");
    await login(supervisor,"DEMO-SUPER");
    await login(other,"DEMO-OTHER");
    const homeCard=student.locator("#homeLiveAssessments .home-live-card").filter({hasText:title});
    const menuCard=menu.locator(".la-card").filter({has:menu.getByRole("heading",{name:title,exact:true})});
    const supervisorCard=supervisor.locator("#homeLiveAssessments .home-live-card").filter({hasText:title});
    const api=async(p:Page)=>p.request.get("/api/live-assessments");
    const visible=async(p:Page)=>(await (await api(p)).json()).assessments.some((a:{title:string})=>a.title===title);
    expect(await visible(student)).toBe(false);
    expect(await visible(supervisor)).toBe(false);
    await expect(homeCard).toHaveCount(0);
    await expect(menuCard).toHaveCount(0);
    const anonymous=await request.get("/api/live-assessments");
    expect(anonymous.status()).toBe(401);
    expect(anonymous.headers()["cache-control"]).toContain("no-store");

    await adminCard.getByRole("button",{name:"Publish assessment"}).click();
    await expect(adminCard.getByText("Open",{exact:true})).toBeVisible();
    await student.bringToFront();
    await student.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await expect(homeCard).toBeVisible({timeout:20000});
    await expect(homeCard).toContainText("2 questions");
    await expect(homeCard).toContainText("5 min");
    expect(await student.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    const href=await homeCard.getByRole("link",{name:"View assessment"}).getAttribute("href");
    expect(href).toMatch(/^\/live-assessments#assessment-/);

    await menu.bringToFront();
    await menu.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await expect(menuCard.getByRole("button",{name:"Start assessment"})).toBeVisible({timeout:20000});
    await supervisor.bringToFront();
    await supervisor.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await expect(supervisorCard).toBeVisible({timeout:20000});
    await expect(supervisorCard).toContainText("Demo cohort A");
    await supervisor.goto(href!);
    const crossCohort=supervisor.locator(".la-card").filter({hasText:title});
    await expect(crossCohort.getByRole("link",{name:"Manage assessment"})).toBeVisible();
    await expect(crossCohort.getByRole("button",{name:"Start assessment"})).toHaveCount(0);
    expect(await visible(other)).toBe(false);
    await other.goto("/live-assessments");
    await expect(other.getByRole("heading",{name:title,exact:true})).toHaveCount(0);
    const feed=await api(student);
    expect(feed.headers()["cache-control"]).toContain("no-store");
    expect(Object.keys((await feed.json()).assessments.find((a:{title:string})=>a.title===title)).sort()).toEqual(
      ["closesAt","cohort","durationMinutes","id","module","questionCount","title"].sort());

    await adminCard.getByRole("button",{name:"Close assessment"}).click();
    await expect(adminCard.getByText("Closed",{exact:true})).toBeVisible();
    await student.bringToFront();
    await student.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await expect(homeCard).toHaveCount(0,{timeout:20000});
    expect(await visible(student)).toBe(false);
    await menu.bringToFront();
    await menu.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await expect(menuCard.getByText("Closed",{exact:true})).toBeVisible({timeout:20000});
    await expect(menuCard.getByRole("button",{name:"Start assessment"})).toHaveCount(0);
  } finally {
    await Promise.all([student.close(),menu.close(),supervisor.close(),other.close()]);
  }
});

test("manual live delivery, participant analytics, release and PDF are scoped",async({page,browser},testInfo)=>{
  test.setTimeout(90000);
  await login(page,"DEMO-ADMIN");
  // Seed the existing fictional question bank for this cohort.
  await page.goto("/exam-prep");
  await expect(page.getByText("Molecular",{exact:true}).first()).toBeVisible();
  await page.goto("/admin/assessments");
  const title="Fictional live class assessment";
  await create(page,title,"Manual",undefined,undefined,true);
  const adminCard=page.locator(".la-card").filter({has:page.getByRole("heading",{name:title,exact:true})});

  const student=await browser.newPage({viewport:{width:390,height:844}});
  await login(student,"DEMO-PBL");
  const nav=student.locator("#sidebar");
  await expect(nav.locator('a[href="/live-assessments"]')).toHaveCount(1);
  await student.goto("/live-assessments");
  await expect(student.getByRole("heading",{name:title,exact:true})).toHaveCount(0);
  await adminCard.getByRole("button",{name:"Publish assessment"}).click();
  await expect(adminCard.getByText("Open",{exact:true})).toBeVisible();
  await student.reload();
  const card=student.locator(".la-card").filter({has:student.getByRole("heading",{name:title,exact:true})});
  await expect(card.getByText("2 questions",{exact:true})).toBeVisible();
  await expect(card.getByText("5 min",{exact:true})).toBeVisible();
  await expect(card.getByText("0/2 attempts used")).toBeVisible();
  expect(await student.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  await student.screenshot({path:testInfo.outputPath("student-live.png"),fullPage:true});
  await card.getByRole("button",{name:"Start assessment"}).click();
  await expect(student).toHaveURL(/\/exam-prep\/[^/]+$/);
  await expect(student.getByLabel("Session controls").getByRole("progressbar")).toBeVisible();
  await expect(student.getByText("All answers saved",{exact:true})).toHaveCount(0);
  await student.locator(".ex-option-label").first().click();
  await expect(student.locator(".ex-save-indicator")).toHaveAttribute("data-save-state","saved");
  await expect(student.getByLabel("Answer explanation")).toHaveCount(0);
  await student.reload();
  await expect(student.locator(".ex-option-row").first().getByRole("radio")).toBeChecked();
  await student.getByRole("button",{name:"Next",exact:true}).click();
  await student.getByRole("button",{name:"Submit session",exact:true}).click();
  await student.getByRole("button",{name:"Confirm submit"}).click();
  await expect(student.getByRole("heading",{name:"Session submitted"})).toBeVisible();
  await expect(student.locator(".ex-results-score-block")).toHaveCount(0);
  await expect(student.locator(".ex-review-section")).toHaveCount(0);
  await student.getByRole("link",{name:"Back to Live Assessments"}).click();
  await expect(card.getByText("1/2 attempts used")).toBeVisible();
  await expect(card.getByText("Submission recorded · results pending")).toBeVisible();
  await card.getByRole("button",{name:"Start another attempt"}).click();
  await expect(student.getByLabel("Time remaining")).toBeVisible();
  await student.getByRole("button",{name:"Leave session"}).click();
  await student.getByRole("button",{name:"Save progress & return to dashboard"}).click();
  await expect(card.getByRole("link",{name:"Resume assessment"})).toBeVisible();
  await card.getByRole("link",{name:"Resume assessment"}).click();
  await student.getByRole("button",{name:"Next",exact:true}).click();
  await student.getByRole("button",{name:"Submit session",exact:true}).click();
  await student.getByRole("button",{name:"Confirm submit"}).click();
  await expect(student.getByRole("heading",{name:"Session submitted"})).toBeVisible();
  await student.getByRole("link",{name:"Back to Live Assessments"}).click();
  await expect(card.getByText("All attempts used",{exact:true})).toBeVisible();

  const other=await browser.newPage();
  await login(other,"DEMO-OTHER");
  await other.goto("/live-assessments");
  await expect(other.getByRole("heading",{name:title,exact:true})).toHaveCount(0);

  await adminCard.getByRole("link",{name:"Analytics"}).click();
  await expect(page.getByRole("heading",{name:"Participant results"})).toBeVisible();
  const row=page.getByRole("row").filter({hasText:"Demo PBL Student"});
  await expect(row).toContainText("DEMO-PBL");
  await expect(row).toContainText("DEMO-PBL");
  await page.getByRole("combobox",{name:"Results view"}).selectOption("all");
  await expect(page.getByRole("row").filter({hasText:"Demo PBL Student"})).toHaveCount(2);
  await page.screenshot({path:testInfo.outputPath("admin-analytics.png"),fullPage:true});
  const pdfHref=await page.getByRole("link",{name:"Export PDF"}).getAttribute("href");
  const pdf=await page.request.get(pdfHref!);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect(pdf.headers()["cache-control"]).toContain("no-store");
  const parser=new PDFParse({data:new Uint8Array(await pdf.body())});
  try{
    const result=await parser.getText();
    expect(result.text).toContain(title);
    expect(result.text).toContain("Demo PBL Student");
    expect(result.text).toContain("DEMO-PBL");
    expect(result.text).not.toContain("Demo Student B");
  }finally{await parser.destroy();}
  const denied=await other.request.get(pdfHref!,{maxRedirects:0});
  expect(denied.status()).toBeGreaterThanOrEqual(300);
  expect(denied.headers()["content-type"]??"").not.toContain("application/pdf");

  await page.getByRole("link",{name:"Live Assessments",exact:true}).last().click();
  // Use the dedicated URL if the persistent sidebar was selected.
  await expect(page).toHaveURL(/\/admin\/assessments$/);
  await adminCard.getByRole("button",{name:"Close assessment"}).click();
  await expect(adminCard.getByRole("button",{name:"Release results"})).toBeVisible();
  await adminCard.getByRole("button",{name:"Release results"}).click();
  await expect(adminCard.getByText("Results released")).toBeVisible();
  await student.reload();
  await card.getByRole("link",{name:"View result"}).click();
  await expect(student.getByRole("heading",{name:"Your result"})).toBeVisible();
  await expect(student.locator(".ex-results-score-block")).toBeVisible();
  await student.close();await other.close();
});

test("scheduled assessments open by server time, future cards are not startable; home links use direct navigation",async({page,browser})=>{
  test.setTimeout(90000);
  await login(page,"DEMO-ADMIN");
  await page.goto("/exam-prep");
  await page.goto("/admin/question-bank?assessment=1");
  const bankCourse=page.locator("#qb-import-course");
  const courseId=await bankCourse.locator('optgroup[label="Molecular"] option').first().getAttribute("value");
  await bankCourse.selectOption(courseId!);
  await page.getByLabel("Question document").setInputFiles({name:"live-only-fixture.txt",mimeType:"text/plain",buffer:Buffer.from("1. Fictional assessment-only question one?\nA. One\nB. Two\nAnswer: A\nExplanation: PRIVATE TEST ONE\n\n2. Fictional assessment-only question two?\nA. Three\nB. Four\nAnswer: B\nExplanation: PRIVATE TEST TWO")});
  await page.getByRole("button",{name:"Preview import"}).click();
  await expect(page.getByRole("heading",{name:"Review live-only-fixture.txt"})).toBeVisible();
  await expect(page.getByLabel("Assessment-only questions (exclude from practice)")).toBeChecked();
  await page.getByLabel("Publish valid questions immediately").check();
  await page.getByRole("button",{name:"Save & publish valid questions"}).click();
  await expect(page.getByText("2 questions published to the bank.",{exact:true})).toBeVisible();
  await page.goto("/admin/assessments");
  const time=(delta:number)=>new Date(Date.now()+delta).toISOString().slice(0,16);
  await create(page,"Fictional scheduled future","Scheduled",time(3600000),time(7200000));
  await page.reload();
  await create(page,"Fictional scheduled open","Scheduled",time(-60000),time(3600000),false,"live-only-fixture.txt");
  const student=await browser.newPage({viewport:{width:1440,height:900}});
  await login(student,"DEMO-PBL");
  const homeOpen=student.locator("#homeLiveAssessments .home-live-card").filter({hasText:"Fictional scheduled open"});
  await expect(homeOpen).toBeVisible();
  await expect(student.locator("#homeLiveAssessments .home-live-card").filter({hasText:"Fictional scheduled future"})).toHaveCount(0);
  await student.locator("#sidebar").getByRole("link",{name:"Live Assessments"}).click();
  await expect(student).toHaveURL(/\/live-assessments$/);
  const upcoming=student.locator(".la-card").filter({has:student.getByRole("heading",{name:"Fictional scheduled future"})});
  await expect(upcoming.getByText("Upcoming",{exact:true})).toBeVisible();
  await expect(upcoming.getByRole("button",{name:"Start assessment"})).toHaveCount(0);
  const open=student.locator(".la-card").filter({has:student.getByRole("heading",{name:"Fictional scheduled open"})});
  await expect(open.getByRole("button",{name:"Start assessment"})).toBeVisible();
  await open.getByRole("button",{name:"Start assessment"}).click();
  await expect(student.locator(".ex-q-stem")).toContainText("Fictional assessment-only question");
  expect(await student.content()).not.toContain("PRIVATE TEST");
  await student.goto("/live-assessments");
  await student.getByRole("link",{name:"Exam Prep",exact:true}).first().click();
  await expect(student).toHaveURL(/\/exam-prep$/);
  const plannerRequests:string[]=[];
  student.on("request",r=>{if(new URL(r.url()).pathname==="/planner")plannerRequests.push(r.url());});
  await student.getByRole("link",{name:"Home",exact:true}).first().click();
  await expect(student).toHaveURL(/\/planner$/);
  await expect(student.locator("#sidebar").getByRole("link",{name:"Live Assessments"})).toBeVisible();
  expect(plannerRequests.filter(url=>url.includes("_rsc"))).toHaveLength(0);
  const html=await student.request.get("/planner");
  const body=await html.text();
  expect(html.headers()["cache-control"]).toContain("no-store");
  const bundled=body.match(/src="(\/planner\/ui\.js\?v=[a-f0-9]+)"/)?.[1];
  expect(bundled).toBeTruthy();
  const asset=await student.request.get(bundled!);
  expect(asset.headers()["cache-control"]).toContain("immutable");
  expect(await asset.text()).not.toContain("Demo PBL Student");
  await student.close();
});

test("assessment time gates distinguish manual, scheduled, open and expired windows",()=>{
  const now=Date.parse("2027-01-02T12:00:00Z");
  const window={opens_at:new Date(now-60000),closes_at:new Date(now+60000),state:"published"};
  expect(assessmentStatus(window,now)).toBe("open");
  expect(assessmentStatus(window,now+60000)).toBe("closed");
  expect(assessmentStatus(window,now-120000)).toBe("scheduled");
  expect(assessmentStatus({...window,state:"draft"},now)).toBe("draft");
  expect(assessmentStatus({...window,closes_at:new Date(MANUAL_CLOSE)},now)).toBe("open");
  expect(assessmentStatus({...window,state:"closed"},now)).toBe("closed");
});
