import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await expect(page.locator('#navTitle')).toHaveText('Dashboard');
  await dismissIntro(page);
  await expect(page.locator('.home-hero h1')).toContainText('Hi,');
}

async function dismissIntro(page: Page) {
  const onboarding = page.locator('#onboardSkip');
  const daily = page.locator('#closeDaily');
  await expect(onboarding.or(daily)).toBeVisible();
  if (await onboarding.isVisible()) await onboarding.click();
  await daily.click();
}

async function notebook(page: Page) {
  if (await page.locator('#menuBtn').isVisible()) await page.locator('#menuBtn').click();
  await page.locator('#sidebar button[data-page="notebook"]').click();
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

test('the redesigned mobile home supports navigation, search, theme and notifications', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage();
    await signIn(page, 'DEMO-OTHER');
    await page.evaluate(`db.tasks.push({id:'home-test-task',title:'Review fictional anatomy notes',due:isoToday(),done:false}); db.events.push({id:'home-test-meeting',title:'Fictional PBL discussion',date:isoToday(),time:'10:00',type:'PBL'}); render();`);
    await expect(page.locator('.home-grid')).toContainText('Review fictional anatomy notes');
    await expect(page.locator('.home-pbl')).toContainText('Fictional PBL discussion');
    await page.locator('.home-pbl button[data-role]').click();
    await expect(page.locator('#modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.mobile-dock')).toBeHidden();
    await expect(page.locator('.crumb')).toBeHidden();
    await expect(page.locator('.home-hero h1')).toContainText('Hi,');
    await page.getByRole('button', { name: 'Toggle dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Notifications', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Notifications', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close notifications' }).click();
    await page.getByRole('searchbox').fill('notebook');
    await page.locator('#homeSearchResults button').click();
    await expect(page.locator('#navTitle')).toHaveText('Class Notebook');
    await notebook(page);
    await page.locator('#menuBtn').click();
    await page.locator('#sidebar button[data-page="academics"]').click();
    await expect(page.locator('#navTitle')).toContainText(/timetable/i);
    await page.locator('#menuBtn').click();
    await page.locator('#sidebar button[data-page="academicworld"]').click();
    await page.locator('#view button[data-page="pbl"]').click();
    await expect(page.locator('#navTitle')).toContainText(/PBL/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    await context.close();
  }
});
