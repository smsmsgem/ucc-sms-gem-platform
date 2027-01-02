import { readFileSync } from "node:fs";
import { wordFixture, pdfFixture } from "./mcq-fixtures";
import { expect, test, type Page } from "@playwright/test";
import {
  grade,
  parseQuestionText,
  questionDraft,
  studentQuestions,
} from "../lib/mcq";
async function login(page: Page, index: string) {
  await page.goto("/login");
  await page.getByLabel("Index number").fill(index);
  await page
    .getByLabel("Password", { exact: true })
    .fill("Fictional classroom only!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/planner$/);
}
test("MCQ parsing, validation and negative scoring preserve explicit keys", () => {
  const questions = parseQuestionText(
    "1. Which number is even?\nA. Three\nB. Four\nAnswer: B\nExplanation: Divisible by two.\n2. Missing key\nA. One\nB. Two",
  );
  expect(questions).toHaveLength(2);
  expect(questionDraft.safeParse(questions[0]).success).toBe(true);
  expect(questionDraft.safeParse(questions[1]).success).toBe(false);
  const q = [
    { ...questions[0], id: "one", questionId: "root" },
    { ...questions[0], id: "two", questionId: "other" },
  ];
  expect(grade(q, { one: 0, two: 1 }, "negative")).toEqual({
    correct: 1,
    wrong: 1,
    unanswered: 0,
    score: 0,
    percentage: 0,
  });
  expect(studentQuestions(q)[0]).not.toHaveProperty("answer");
  expect(studentQuestions(q)[0]).not.toHaveProperty("explanation");
});
test("admin import review → practice → timed exam → controlled live assessment", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  await login(page, "DEMO-ADMIN");
  await page.goto("/admin");
  await expect(page.getByRole("link", {name:"Question Bank",exact:true})).toBeVisible();
  await expect(page.getByRole("link", {name:"Live Assessments",exact:true})).toBeVisible();

  await page.goto("/admin/courses");
  await page.getByLabel("Module", { exact: true }).fill("Exam preparation");
  await page.getByLabel("Course name").fill("Fictional MCQ Foundations");
  await page.getByRole("button", { name: "Create course" }).click();
  await expect(
    page.getByRole("link", { name: "Fictional MCQ Foundations" }),
  ).toBeVisible();
  for (const [name, buffer] of [
    ["fictional.docx", wordFixture],
    ["fictional.pdf", pdfFixture],
  ] as const) {
    await page.goto("/admin/question-bank?importer=1");
    await page
      .getByLabel("Course", { exact: true })
      .first()
      .selectOption({ label: "Fictional MCQ Foundations" });
    await page
      .getByLabel("Question document")
      .setInputFiles({ name, mimeType: "application/octet-stream", buffer });
    await page.getByRole("button", { name: "Preview import" }).click();
    await expect(
      page.getByRole("heading", { name: "Review " + name }),
    ).toBeVisible();
    await expect(
      page.getByText("Question 1 · Ready for review", { exact: true }),
    ).toBeVisible();
  }
  await page.goto("/admin/question-bank?importer=1");
  await page
    .getByLabel("Course", { exact: true })
    .first()
    .selectOption({ label: "Fictional MCQ Foundations" });
  await page
    .getByLabel("Or paste question text")
    .fill(
      "1. Is four even?\nA. Yes\nB. No\nAnswer: A\n\n2. Is four even?\nA. Yes\nB. No\n\n3. Is nine odd?\nA. Yes\nB. No\nAnswer: A",
    );
  await page.getByRole("button", { name: "Preview import" }).click();
  await expect(
    page.getByRole("heading", { name: "Review Pasted questions" }),
  ).toBeVisible();
  await expect(page.getByText(/Repeated in this import/)).toHaveCount(2);
  await expect(page.getByText(/Question 2 · Needs correction/)).toBeVisible();
  await page.getByLabel("Topic for this batch").fill("Basic arithmetic");
  await page.getByRole("button", { name: "Save valid drafts" }).click();
  await expect(page.getByText("1 draft saved.", { exact: true })).toBeVisible();
  // A completed review has no remaining valid new records; repeat saves are disabled.
  await expect(page.getByRole("button", { name: "Save valid drafts" })).toBeDisabled();

  await page.goto("/admin/question-bank?importer=1");
  await page
    .getByLabel("Course", { exact: true })
    .first()
    .selectOption({ label: "Fictional MCQ Foundations" });
  await page.getByLabel("Question document").setInputFiles({
    name: "fictional.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "1. Which fictional number is even?\nA. Three\nB. Four\nAnswer: B\nExplanation: FICTIONAL PRIVATE RATIONALE four is even.",
    ),
  });
  await page.getByRole("button", { name: "Preview import" }).click();
  await expect(
    page.getByRole("heading", { name: "Review fictional.txt" }),
  ).toBeVisible();
  const review = page.locator("details").filter({
    has: page.locator("summary", {
      hasText: "Question 1 · Ready for review",
    }),
  });
  await review.locator("summary").click();
  await review.getByLabel("Publish after saving").check();
  await review
    .getByRole("button", { name: "Save question", exact: true })
    .click();
  await expect(review.getByRole("status")).toContainText("Saved.");
  const student = await browser.newPage();
  await login(student, "DEMO-PBL");
  await student.goto("/exam-prep");
  await student.getByRole("button", { name: /^Exam preparation/ }).click();
  await student
    .getByLabel("Course", { exact: true })
    .selectOption({ label: "Fictional MCQ Foundations" });
  await student.getByLabel("Questions", { exact: true }).fill("1");
  await student
    .getByRole("button", { name: "Start practice", exact: true })
    .click();
  await expect(
    student.getByRole("heading", { name: "Which fictional number is even?" }),
  ).toBeVisible();
  const stalePractice = await browser.newPage();
  await login(stalePractice, "DEMO-PBL");
  await stalePractice.goto(student.url());
  await student.getByLabel("B. Four", { exact: true }).check();
  await expect(
    student.getByText("Correct · Correct answer: B", { exact: true }),
  ).toBeVisible();
  await stalePractice.getByLabel("A. Three", { exact: true }).check();
  await expect(
    stalePractice.getByLabel("B. Four", { exact: true }),
  ).toBeChecked();
  await expect(
    stalePractice.getByText("Correct · Correct answer: B", { exact: true }),
  ).toBeVisible();
  await stalePractice.close();
  await student.getByRole("button", { name: "Bookmark", exact: true }).click();
  await expect(
    student.getByRole("button", { name: "Remove bookmark" }),
  ).toBeVisible();
  const practice = student.url();
  await student.reload();
  await expect(
    student.getByText("Correct · Correct answer: B", { exact: true }),
  ).toBeVisible();
  student.once("dialog", (d) => d.accept());
  await student.getByRole("button", { name: "Submit session" }).click();
  await expect(
    student.getByRole("heading", { name: "Your result" }),
  ).toBeVisible();
  await expect(student.getByText("100% · 1/1 points")).toBeVisible();
  const other = await browser.newPage();
  await login(other, "DEMO-OTHER");
  await other.goto(practice);
  await expect(other.getByText("This page could not be found.")).toBeVisible();
  await other.goto("/admin/question-bank");
  await expect(other).toHaveURL(/\/planner$/);
  await student.goto("/exam-prep?tab=exams");
  await student.getByRole("button", { name: /^Exam preparation/ }).click();
  await student
    .getByLabel("Course", { exact: true })
    .selectOption({ label: "Fictional MCQ Foundations" });
  await student.getByLabel("Questions", { exact: true }).fill("1");
  await student.getByRole("button", { name: "Start practice exam" }).click();
  await expect(
    student.getByRole("heading", { name: "Practice exam" }),
  ).toBeVisible();
  await student.context().setOffline(true);
  await student.getByLabel("B. Four", { exact: true }).check();
  await expect(student.getByRole("status")).toContainText(
    "Offline or connection interrupted",
  );
  await student.context().setOffline(false);
  await expect(student.getByRole("status")).toContainText("All answers saved");
  expect(await student.content()).not.toContain("FICTIONAL PRIVATE RATIONALE");
  await student.getByLabel("A. Three", { exact: true }).check();
  await expect(student.getByRole("status")).toContainText("All answers saved");
  const exam = student.url();
  // Editing the bank must not change the answer key already captured by this exam.
  async function reviseAnswer(answer: string, explanation: string) {
    await page.goto("/admin/question-bank");
    const saved = page.locator("article.mb-card").filter({hasText:"Which fictional number is even?"});
    await saved.getByRole("link",{name:"Open",exact:true}).click();
    await page.getByRole("button",{name:"Answers",exact:true}).click();
    await page.getByLabel("Correct answer "+String.fromCharCode(65+Number(answer))).check();
    await page.getByRole("button",{name:"Explanation",exact:true}).click();
    await page.getByRole("textbox",{name:"Explanation",exact:true}).fill(explanation);
    await page.getByRole("button",{name:"Save and publish",exact:true}).click();
    await expect(page.getByRole("status")).toContainText("Saved.");
  }
  await reviseAnswer("0", "Fictional newer revision rationale.");
  await student.reload();
  await expect(student.getByLabel("A. Three", { exact: true })).toBeChecked();
  student.once("dialog", (d) => d.accept());
  await student.getByRole("button", { name: "Submit session" }).click();
  await expect(student.getByText("0% · 0/1 points")).toBeVisible();
  await expect(
    student.getByText("Correct answer: Four", { exact: true }),
  ).toBeVisible();
  await reviseAnswer("1", "FICTIONAL PRIVATE RATIONALE four is even.");
  await page.goto("/admin/assessments");
  await page.getByText("Create assessment", { exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Fictional live MCQ");
  await page
    .getByLabel("Course", { exact: true })
    .selectOption({ label: "Fictional MCQ Foundations" });
  const datetime = (delta: number) =>
    new Date(Date.now() + delta).toISOString().slice(0, 16);
  await page.getByLabel("Opens (Ghana time)").fill(datetime(-60000));
  await page.getByLabel("Closes (Ghana time)").fill(datetime(3600000));
  await page
    .getByLabel("Which fictional number is even?", { exact: true })
    .check();
  await page.getByRole("button", { name: "Save assessment draft" }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await page.getByRole("button", { name: "Publish assessment" }).click();
  await expect(
    page.getByRole("button", { name: "Close assessment" }),
  ).toBeVisible();
  await student.goto("/exam-prep?tab=live");
  await student
    .getByRole("button", { name: "Start or resume assessment" })
    .click();
  await expect(
    student.getByRole("heading", { name: "Fictional live MCQ" }),
  ).toBeVisible();
  expect(await student.content()).not.toContain("FICTIONAL PRIVATE RATIONALE");
  await student.getByLabel("B. Four", { exact: true }).check();
  await expect(student.getByRole("status")).toContainText("All answers saved");
  const live = student.url();
  const second = await browser.newPage();
  await login(second, "DEMO-PBL");
  await second.goto(live);
  await expect(second.getByLabel("B. Four", { exact: true })).toBeChecked();
  await second.goto("/exam-prep?tab=live");
  await second
    .getByRole("link", { name: "Resume assessment", exact: true })
    .click();
  await expect(second).toHaveURL(live);
  student.once("dialog", (d) => d.accept());
  await student.getByRole("button", { name: "Submit session" }).click();
  await expect(
    student.getByRole("heading", { name: "Session submitted" }),
  ).toBeVisible();
  await second.goto("/exam-prep?tab=live");
  await expect(
    second.getByText("All attempts used", { exact: true }),
  ).toBeVisible();
  expect(await student.content()).not.toContain("FICTIONAL PRIVATE RATIONALE");
  await student.reload();
  await expect(
    student.getByRole("heading", { name: "Session submitted" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close assessment" }).click();
  await page.getByRole("button", { name: "Release results" }).click();
  await student.goto("/exam-prep?tab=live");
  await student
    .getByRole("link", { name: "Review last result", exact: true })
    .click();
  await expect(student.getByText("100% · 1/1 points")).toBeVisible();
  await expect(
    student.getByText("FICTIONAL PRIVATE RATIONALE four is even.", {
      exact: true,
    }),
  ).toBeVisible();
  const report = await page.request.get("/admin/assessments/export");
  expect(report.headers()["content-type"]).toContain("text/csv");
  const reportText = await report.text();
  expect(reportText).toContain("Fictional live MCQ");
  expect(reportText).not.toContain("Demo PBL Student");
  await student.setViewportSize({ width: 390, height: 844 });
  await student.goto("/exam-prep");
  expect(
    await student.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await student.screenshot({
    path: "test-results/exam-prep-mobile.png",
    fullPage: true,
  });
  await page.screenshot({
    path: "test-results/exam-admin-desktop.png",
    fullPage: true,
  });
  await Promise.all([student.close(), other.close(), second.close()]);
  expect(exam).toContain("/exam-prep/");
});

test("server deadline finalizes an unanswered timed exam", async ({ page }) => {
  test.setTimeout(90000);
  await login(page, "DEMO-PEER");
  await page.goto("/exam-prep?tab=exams");
  await page.getByRole("button", { name: /^Exam preparation/ }).click();
  await page
    .getByLabel("Course", { exact: true })
    .selectOption({ label: "All disciplines" });
  await page.getByLabel("Questions", { exact: true }).fill("1");
  await page.getByLabel("Time in minutes").fill("1");
  await page.getByRole("button", { name: "Start practice exam" }).click();
  await expect(
    page.getByRole("heading", { name: "Practice exam" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/exam-prep\/[a-f0-9-]{36}$/);
  const attemptId = page.url().split("/").pop()!;
  const questionId = await page
    .locator("input[type=radio]")
    .first()
    .getAttribute("name");
  await expect(page.getByRole("heading", { name: "Your result" })).toBeVisible({
    timeout: 75000,
  });
  await expect(
    page.getByText("0 correct · 0 wrong · 1 unanswered"),
  ).toBeVisible();
  const manifest = JSON.parse(
    readFileSync(".next/server/server-reference-manifest.json", "utf8"),
  ).node as Record<string, { filename: string; exportedName: string }>;
  const answerId = Object.entries(manifest).find(
    ([, v]) =>
      v.filename === "app/exam-prep/actions.ts" &&
      v.exportedName === "answerQuestion",
  )![0];
  const response = await page.request.post(page.url(), {
    headers: {
      "Next-Action": answerId,
      "Content-Type": "text/plain;charset=UTF-8",
      Origin: "http://localhost:3100",
    },
    data: JSON.stringify([attemptId, questionId, 1]),
  });
  expect(await response.text()).toContain("This session has ended");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your result" }),
  ).toBeVisible();
});
