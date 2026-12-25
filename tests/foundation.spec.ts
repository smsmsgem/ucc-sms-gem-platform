import { expect, test, type Page } from '@playwright/test';

const password = 'Fictional classroom only!';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('cohort approval, one-time activation, persistent tasks, and isolation', async ({ page, browser }) => {
  await page.goto('/admin/roster');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, 'DEMO-ADMIN');
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
  await expect(page.getByRole('heading', { name: 'Welcome, Demo Administrator' })).toBeVisible();
  await page.getByLabel('New task').fill('Review the roster');
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.getByText('Review the roster')).toBeVisible();
  await page.getByRole('link', { name: 'Admin Console' }).click();
  await page.getByRole('link', { name: 'Student roster', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Student roster' })).toBeVisible();
  await expect(page.getByText('DEMO-OTHER')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
  await page.getByLabel('Student name').fill('Fictional Test Student');
  await page.getByLabel('Index number').fill('TEST-APPROVED');
  await page.getByRole('button', { name: 'Approve student' }).click();
  const code = await page.locator('[role=status] code').textContent();
  expect(code).toMatch(/^[a-f0-9]{48}$/);
  await expect(page.getByText('TEST-APPROVED')).toBeVisible();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const student = await mobile.newPage();
  await student.goto('/activate');
  await student.getByLabel('Index number').fill('TEST-APPROVED');
  await student.getByLabel('Activation code').fill(code!);
  await student.getByLabel('Password').fill(password);
  await student.getByRole('button', { name: 'Activate account' }).click();
  await expect(student).toHaveURL(/\/planner$/);
  await student.goto('/previous-dashboard');
  await expect(student.getByRole('heading', { name: 'Welcome, Fictional Test Student' })).toBeVisible();
  await expect(student.getByText('Review the roster')).toHaveCount(0);
  expect(await student.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await student.locator('summary').filter({ hasText: 'Menu' }).click();
  await expect(student.getByRole('link', { name: 'Home' })).toBeVisible();
  await expect(student.getByRole('link', { name: 'Admin Console' })).toHaveCount(0);
  await student.locator('summary').filter({ hasText: 'Menu' }).click();
  await student.getByLabel('New task').fill('Review fictional case notes');
  await student.getByRole('button', { name: 'Add task' }).click();
  await student.getByRole('button', { name: 'Complete Review fictional case notes' }).click();
  await expect(student.getByRole('button', { name: 'Reopen Review fictional case notes' })).toBeVisible();
  const session = (await mobile.cookies()).find(cookie => cookie.name === 'gem_session');
  expect(session?.httpOnly).toBe(true);
  await student.getByRole('button', { name: 'Sign out' }).click();
  await expect(student).toHaveURL(/\/login$/);
  await mobile.addCookies([session!]);
  await student.goto('/previous-dashboard');
  await expect(student).toHaveURL(/\/login$/);
  await signIn(student, 'TEST-APPROVED');
  await expect(student).toHaveURL(/\/planner$/);
  await student.goto('/previous-dashboard');
  await expect(student.getByRole('button', { name: 'Reopen Review fictional case notes' })).toBeVisible();
  await student.goto('/admin/roster');
  await expect(student).toHaveURL(/\/planner$/);
  await student.goto('/previous-dashboard');

  await student.getByRole('button', { name: 'Sign out' }).click();
  await student.goto('/activate');
  await student.getByLabel('Index number').fill('TEST-APPROVED');
  await student.getByLabel('Activation code').fill(code!);
  await student.getByLabel('Password').fill(password);
  await student.getByRole('button', { name: 'Activate account' }).click();
  await expect(student.getByRole('alert').filter({ hasText: 'Check your details and try again later.' })).toBeVisible();
  await signIn(student, 'DEMO-OTHER');
  await expect(student).toHaveURL(/\/planner$/);
  await student.goto('/previous-dashboard');
  await expect(student.getByRole('heading', { name: 'Welcome, Demo Student B' })).toBeVisible();
  await expect(student.getByText('Review fictional case notes')).toHaveCount(0);
  await mobile.close();
});
