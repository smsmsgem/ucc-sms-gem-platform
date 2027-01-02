import { expect, test, type Page } from "@playwright/test";

async function start(page: Page, mode: "Trial" | "Exam") {
  await page.goto("/login");
  await page.getByLabel("Index number").fill("DEMO-OTHER");
  await page.getByLabel("Password", { exact: true }).fill("Fictional classroom only!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto("/exam-prep");
  await page.getByRole("region", { name: "Study Modules" }).getByText("Molecular", { exact: true }).click();
  await page.getByRole("button", { name: /All Disciplines/ }).click();
  await expect(page.getByText("Confirm each answer", { exact: false })).toHaveCount(0);
  await page.getByRole("radio", { name: mode, exact: true }).click();
  await page.getByLabel("Questions", { exact: true }).fill("2");
  await page.getByRole("button", { name: mode === "Trial" ? /Begin Trial/ : /Start Exam/ }).click();
  await expect(page).toHaveURL(/\/exam-prep\/[^/?]+$/);
  await expect(page.locator(".ex-question-surface")).toBeVisible();
  await expect(page.locator(".ex-options-fieldset")).toBeEnabled();
}

async function assertControls(page: Page) {
  const header = page.getByLabel("Session controls");
  await expect(header.getByRole("button")).toHaveCount(3);
  await expect(header.getByRole("progressbar")).toBeVisible();
  await expect(header.getByText("All answers saved")).toHaveCount(0);
  const theme = (await header.getByRole("button", { name: "Choose theme" }).boundingBox())!;
  const calc = (await header.getByRole("button", { name: "Open calculator" }).boundingBox())!;
  const close = (await header.getByRole("button", { name: "Leave session" }).boundingBox())!;
  expect(calc.x).toBeGreaterThan(theme.x);
  expect(close.x - calc.x).toBeGreaterThan(calc.x - theme.x);
  const card = page.locator(".ex-question-surface");
  await expect(card.getByText("Question 1", { exact: true })).toBeVisible();
  await expect(card.getByRole("button", { name: "Flag", exact: true })).toBeVisible();
  await expect(card.locator(".ex-option-row, .ex-explanation-card")).toHaveCount(0);
  expect(await page.locator(".ex-option-row").count()).toBeGreaterThan(1);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const footer = page.getByLabel("Question controls");
    const controls = await footer.getByRole("button").all();
    expect(controls).toHaveLength(3);
    const boxes = await Promise.all(controls.map((button) => button.boundingBox()));
    expect(boxes.every(Boolean)).toBeTruthy();
    for (const b of boxes) {
      expect(Math.abs(b!.width - boxes[0]!.width)).toBeLessThan(1.5);
      expect(Math.abs(b!.height - boxes[0]!.height)).toBeLessThan(1.5);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();
  }
}

test("Trial answers save immediately, survive refresh, and submit with separate cards", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, "Trial");
  await assertControls(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".ex-option-label").first().click();
  await expect(page.locator(".ex-option-row").first().getByRole("radio")).toBeChecked();
  await expect(page.getByLabel("Answer explanation")).toBeVisible();
  await expect(page.locator(".ex-save-indicator")).toHaveAttribute("data-save-state", "saved");
  await page.reload();
  await expect(page.locator(".ex-option-row").first().getByRole("radio")).toBeChecked();
  await expect(page.getByLabel("Answer explanation")).toBeVisible();
  await page.getByRole("button", { name: "Question navigator" }).click();
  await expect(page.getByRole("button", { name: "Question 1, answered", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Question 2", exact: true }).click();
  await page.locator(".ex-option-label").nth(1).click();
  await page.getByRole("button", { name: "Submit session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page.getByRole("heading", { name: "Your result" })).toBeVisible();
  await expect(page.locator(".ex-stat-tile").filter({ hasText: "Unanswered" }).locator("strong")).toHaveText("0");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your result" })).toBeVisible();
});

test("Trial recovers a locally queued answer after a failed request and refresh", async ({ page }) => {
  await start(page, "Trial");
  const sessionUrl = page.url();
  await page.route(sessionUrl, (route) =>
    route.request().method() === "POST" ? route.abort("failed") : route.continue());
  await page.locator(".ex-option-label").first().click();
  await expect(page.locator(".ex-answer-save-status")).toContainText("Connection interrupted");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Submit session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page.locator(".ex-answer-save-status")).toContainText("Reconnect before submitting");
  await page.unroute(sessionUrl);
  await page.reload();
  await expect(page.locator(".ex-option-row").first().getByRole("radio")).toBeChecked();
  await expect(page.locator(".ex-save-indicator")).toHaveAttribute("data-save-state", "saved");
  // Verify a second reload without pending edits reads the saved server response.
  await page.reload();
  await expect(page.locator(".ex-option-row").first().getByRole("radio")).toBeChecked();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Submit session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page.getByRole("heading", { name: "Your result" })).toBeVisible();
  await expect(page.locator(".ex-stat-tile").filter({ hasText: "Unanswered" }).locator("strong")).toHaveText("1");
});

test("Timed exam retains the latest choice across refresh without revealing answers", async ({ page }) => {
  await start(page, "Exam");
  await expect(page.getByLabel("Time remaining")).toBeVisible();
  await page.locator(".ex-option-label").first().click();
  await page.locator(".ex-option-label").nth(1).click();
  await expect(page.locator(".ex-save-indicator")).toHaveAttribute("data-save-state", "saved");
  await page.reload();
  await expect(page.locator(".ex-option-row").nth(1).getByRole("radio")).toBeChecked();
  await expect(page.getByLabel("Time remaining")).toBeVisible();
  await expect(page.getByLabel("Answer explanation")).toHaveCount(0);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Submit session", exact: true }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page.getByRole("heading", { name: "Your result" })).toBeVisible();
  await expect(page.locator(".ex-stat-tile").filter({ hasText: "Unanswered" }).locator("strong")).toHaveText("1");
});
