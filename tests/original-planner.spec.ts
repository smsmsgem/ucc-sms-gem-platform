import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await expect(page.locator('#navTitle')).toHaveText('Dashboard');
  await dismissIntro(page);
}

async function dismissIntro(page: Page) {
  const onboarding = page.locator('#onboardSkip');
  const daily = page.locator('#closeDaily');
  await expect(onboarding.or(daily)).toBeVisible();
  if (await onboarding.isVisible()) await onboarding.click();
  await daily.click();
}

async function notebook(page: Page) {
  const nav = await page.locator('.mobile-dock').isVisible() ? '.mobile-dock' : '#sidebar';
  await page.locator(nav + ' button[data-page="notebook"]').click();
  await expect(page.locator('#navTitle')).toHaveText('Class Notebook');
}

test('the signed-in ZIP planner runs and keeps notes private on the same browser', async ({ page }) => {
  await page.goto('/planner');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, 'DEMO-OTHER');
  expect((await page.request.get('/planner/icon-192.png')).ok()).toBeTruthy();
  expect((await page.request.get('/planner/sw.js')).status()).toBe(404);
  await expect(page.getByText('Developed by Josephine Jessica Ackah', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Admin Console' })).toHaveCount(0);
  await notebook(page);
  await page.locator('#noteTitle').fill('Fictional ZIP planner lecture');
  await page.locator('.rich-editor[data-save="classnote_draft"]').fill('Persistence in the original notebook.');
  await page.locator('#noteSaveButton').click();
  await expect(page.getByRole('heading', { name: 'Fictional ZIP planner lecture' })).toBeVisible();
  await page.reload();
  await dismissIntro(page);
  await notebook(page);
  await expect(page.getByRole('heading', { name: 'Fictional ZIP planner lecture' })).toBeVisible();

  if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, 'DEMO-ADMIN');
  await expect(page.getByRole('link', { name: 'Admin Console' })).toHaveCount(1);
  await notebook(page);
  await expect(page.getByRole('heading', { name: 'Fictional ZIP planner lecture' })).toHaveCount(0);
});

test('the ZIP planner keeps its mobile dock and original timetable and PBL tools', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage();
    await signIn(page, 'DEMO-OTHER');
    await expect(page.locator('.mobile-dock')).toBeVisible();
    await notebook(page);
    await page.locator('.mobile-dock button[data-page="academics"]').click();
    await expect(page.locator('#navTitle')).toContainText(/timetable/i);
    await page.locator('.mobile-dock button[data-page="academicworld"]').click();
    await page.locator('#view button[data-page="pbl"]').click();
    await expect(page.locator('#navTitle')).toContainText(/PBL/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    await context.close();
  }
});
