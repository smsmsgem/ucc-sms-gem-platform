import { expect, test } from "@playwright/test";

test("MCQ manager, dedicated editor, hierarchy, scope and bulk operations", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(15000);
  await page.goto("/login");
  await page.getByLabel("Index number").fill("DEMO-ADMIN");
  await page
    .getByLabel("Password", { exact: true })
    .fill("Fictional classroom only!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto("/admin/question-bank");
  await expect(page.getByRole("heading", { name: "MCQ Bank" })).toBeVisible();
  await page.getByRole("link", { name: "New question", exact: true }).click();
  await page
    .getByLabel("Question stem")
    .fill("Fictional bank editor question unique?");
  await page.getByRole("button", { name: "Answers", exact: true }).click();
  for (const [letter, value] of [
    ["A", "Alpha"],
    ["B", "Beta"],
    ["C", "Gamma"],
    ["D", "Delta"],
  ])
    await page.getByLabel("Option " + letter, { exact: true }).fill(value);
  await page.getByLabel("Correct answer B").check();
  await page.getByRole("button", { name: "Explanation", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Explanation", exact: true })
    .fill("Fictional rationale.");
  await page
    .getByRole("button", { name: "Classification", exact: true })
    .click();
  const anatomy = await page
    .getByLabel("Module & discipline")
    .locator('optgroup[label*="Musculoskeletal"]')
    .locator("option")
    .filter({ hasText: "Anatomy" })
    .first()
    .getAttribute("value");
  await page.getByLabel("Module & discipline").selectOption(anatomy!);
  await page.getByLabel("Topic", { exact: true }).fill("Bank test");
  await page.getByRole("button", { name: "Media", exact: true }).click();
  await page
    .getByLabel("Attach images")
    .setInputFiles({
      name: "fixture.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
        "base64",
      ),
    });
  await expect(
    page.getByRole("img", { name: "Question attachment" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(
    page.getByText("Fictional bank editor question unique?", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save and publish", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/question-bank\/[a-f0-9-]{36}$/);
  const questionUrl = page.url();
  await page.getByRole("link", { name: "Back to MCQ Bank" }).click();
  await page
    .getByLabel("Search bank")
    .fill("Fictional bank editor question unique");
  const card = page
    .locator("article.mb-card")
    .filter({ hasText: "Fictional bank editor question unique?" });
  await expect(card).toBeVisible();
  await expect(
    card.getByRole("img", { name: "Question attachment" }),
  ).toBeVisible();
  const queryId = questionUrl.split("/").pop();
  const exported = await page.request.get(
    "/api/admin/mcq-bank/export?ids=" + queryId,
  );
  expect(exported.status()).toBe(200);
  expect((await exported.json())[0]).toMatchObject({
    vignette: "Fictional bank editor question unique?",
    correctAnswer: "B",
  });
  await page.getByRole("button", { name: "List", exact: true }).click();
  await expect(page.locator(".mb-questions")).toHaveClass(/is-list/);
  await card.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Bulk actions" }).click();
  await page
    .getByRole("combobox", { name: "Action", exact: true })
    .selectOption("disable_practice");
  await page.getByRole("button", { name: "Apply action" }).click();
  await expect(page.getByRole("status")).toContainText(
    "1 question set to assessment-only.",
  );
  await expect(
    card.getByText("Assessment only", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Legacy", exact: true }).click();
  await page
    .getByRole("button", { name: /Musculoskeletal.*disciplines/ })
    .click();
  await page.getByRole("button", { name: /Anatomy.*questions/ }).click();
  await expect(card).toBeVisible();
  if (process.env.GEM_SCREENSHOTS)
    await page.screenshot({
      path: process.env.GEM_SCREENSHOTS + "/gem-mcq-bank-desktop.png",
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "MCQ Bank" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  if (process.env.GEM_SCREENSHOTS)
    await page.screenshot({
      path: process.env.GEM_SCREENSHOTS + "/gem-mcq-bank-mobile.png",
    });
  const other = await browser.newPage();
  await other.goto("/login");
  await other.getByLabel("Index number").fill("DEMO-PBL");
  await other
    .getByLabel("Password", { exact: true })
    .fill("Fictional classroom only!");
  await other.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(other).toHaveURL(/\/planner$/);
  expect((await other.request.get("/api/admin/mcq-bank")).status()).toBe(403);
  await other.goto(questionUrl);
  await expect(other).toHaveURL(/\/planner$/);
  await other.close();
});
