import { expect, test, type Page } from "@playwright/test";
import { associateImages, contentKey, importBatches, parseQuestionText, resolveCourse } from "../lib/mcq-import";
import { questionDraft, studentQuestions } from "../lib/mcq";

const fixture = `MODULE: Musculoskeletal
DISCIPLINE: Anatomy
1. A clinical case lasting
24 hours needs assessment.
[IMAGE_1]
(A) First choice
B) Second
Answer:
B
Explanation:
Original rationale.
Additional rationale.
DISCIPLINE: Physiology
Q2: Another question?
A. One
B. Two
F. Six
Answer: F
MODULE: Molecular
3. Unknown discipline
A. First
B. Second
4. Conflicting keys
*A. First
B. Second
Answer: B
`;

test("tagged parser preserves source order, images, split keys and incomplete records", () => {
  const parsed = parseQuestionText(fixture);
  expect(parsed).toHaveLength(4);
  expect(parsed[0]).toMatchObject({
    module:"Musculoskeletal",discipline:"Anatomy",sourceNumber:1,
    stem:"A clinical case lasting\n24 hours needs assessment.",
    options:["First choice","Second"],answer:1,
    explanation:"Original rationale.\nAdditional rationale.",imageIds:["IMAGE_1"],
  });
  expect(parsed[1]).toMatchObject({discipline:"Physiology",answer:-1});
  expect(parsed[2]).toMatchObject({module:"Molecular",discipline:"",answer:-1});
  expect(parsed[3].answer).toBe(-1);
  expect(parsed[3].issues).toContain("Conflicting answer keys.");
  expect(questionDraft.safeParse(parsed[0]).success).toBe(true);
  expect(questionDraft.safeParse(parsed[2]).success).toBe(false);
  expect(parseQuestionText("1. Stem\nA. First\nB. Second\nAnswer: A and B")[0].answer).toBe(-1);
  const courses = [
    {id:"anatomy",module:"Musculoskeletal",name:"Anatomy"},
    {id:"physio",module:"Musculoskeletal",name:"Physiology"},
  ];
  expect(resolveCourse(parsed[0],courses)).toBe("anatomy");
  expect(resolveCourse(parsed[1],courses,courses[0])).toBe("physio");
  expect(resolveCourse(parsed[2],courses,courses[0])).toBeNull();
  expect(resolveCourse({...parsed[0],module:"",discipline:""},courses,courses[0])).toBe("anatomy");
  expect(contentKey(parsed[0],"anatomy")).toBe(contentKey({...parsed[0],options:[...parsed[0].options].reverse()},"anatomy"));
  expect(contentKey(parsed[0],"anatomy")).not.toBe(contentKey(parsed[0],"physio"));
  expect(importBatches(Array.from({length:63},(_,i)=>i)).map(q=>q.length)).toEqual([25,25,13]);
  const img = {id:"IMAGE_1",dataUri:"data:image/png;base64,test"};
  const pdf = {id:"IMAGE_2",dataUri:"data:image/png;base64,test",page:1};
  expect(associateImages([{...parsed[0],pages:[1]}],[img,pdf])[0]).toMatchObject({imageIds:["IMAGE_1"],candidateImageIds:["IMAGE_2"]});
  const projection = studentQuestions([{...parsed[0],images:[img.dataUri],id:"id",questionId:"q"}]);
  expect(projection[0].images).toEqual([img.dataUri]);
  expect(projection[0]).not.toHaveProperty("answer");
});

async function login(page: Page, index: string) {
  await page.goto("/login");
  await page.getByLabel("Index number").fill(index);
  await page.getByLabel("Password",{exact:true}).fill("Fictional classroom only!");
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page).toHaveURL(/\/planner$/);
}

test("tagged Markdown and MedNexus JSON import map across disciplines, restore review and retain images", async ({page,browser}) => {
  test.setTimeout(120_000);
  await login(page,"DEMO-ADMIN");
  await page.goto("/admin/question-bank?importer=1");
  await page.getByLabel("Question document").setInputFiles({
    name:"tagged.md",mimeType:"text/markdown",
    buffer:Buffer.from(`# MODULE: Musculoskeletal
## DISCIPLINE: Anatomy
1. Fictional anatomy importer example?
A. One
B. Two
Answer: B
## DISCIPLINE: Physiology
2. Fictional physiology importer example?
A. One
B. Two
Answer: A
## DISCIPLINE: Unknown course
3. Needs an explicit category?
A. One
B. Two
Answer: A`),
  });
  await page.getByRole("button",{name:"Preview import"}).click();
  await expect(page.getByRole("heading",{name:"Review tagged.md"})).toBeVisible();
  await expect(page.getByText("3 extracted · 2 ready to save · 1 need correction")).toBeVisible();
  const previewUrl = page.url();
  await page.goto("/admin/question-bank?importer=1");
  await page.getByText("Recent imports — reopen a saved review").click();
  await page.getByRole("link",{name:/tagged.md · 0\/3 saved/}).click();
  await expect(page).toHaveURL(previewUrl);
  await page.getByRole("button",{name:"Save valid drafts"}).click();
  await expect(page.getByText("2 drafts saved.",{exact:true})).toBeVisible();
  await page.goto("/admin/question-bank?importer=1");
  // A tiny valid original fixture image, not a patient image.
  const media = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=";
  await page.getByLabel("Question document").setInputFiles({
    name:"med-format.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify([{
      module:"Musculoskeletal",subject:"Anatomy",vignette:"Fictional illustration importer example?",
      options:[{id:"A",text:"One"},{id:"B",text:"Two"}],correctAnswer:"A",
      explanation:{details:"Original explanation."},mediaBase64:media,
    }])),
  });
  await page.getByRole("button",{name:"Preview import"}).click();
  await expect(page.getByRole("heading",{name:"Review med-format.json"})).toBeVisible();
  const row = page.locator("details.qb-review-item").filter({hasText:"Fictional illustration importer example?"});
  await row.locator("summary").click();
  await expect(row.getByRole("img",{name:"Source image 1"})).toBeVisible();
  await expect(row.getByLabel("Include image 1")).toBeChecked();
  await row.getByLabel("Publish after saving").check();
  await row.getByRole("button",{name:"Save question",exact:true}).click();
  await expect(row.getByRole("status")).toContainText("Saved.");
  const student = await browser.newPage();
  await login(student,"DEMO-PBL");
  await student.goto(page.url());
  await expect(student).toHaveURL(/\/planner$/);
  await student.close();
});
