import { expect, test, type Page } from '@playwright/test';

const password = 'Fictional classroom only!';
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Accra', dateStyle: 'short' }).format();
const nextWeek = new Date(Date.parse(today) + 7 * 86400000).toISOString().slice(0, 10);

async function logIn(page: Page, index: string, invitation?: string) {
  await page.goto(invitation ? '/activate' : '/login');
  await page.getByLabel('Index number').fill(index);
  if (invitation) await page.getByLabel('Activation code').fill(invitation);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: invitation ? 'Activate account' : 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
}

test('cohort publishing, weekly classes and private scheduling', async ({ page, browser }) => {
  await logIn(page, 'DEMO-ADMIN');
  await page.getByRole('link', { name: 'Admin Console' }).click();
  await page.goto('/admin/schedule');
  for (const [kind, title] of [['announcement', 'Class notice'], ['lecture', 'Weekly anatomy'], ['assignment', 'Anatomy worksheet']]) {
    await page.getByLabel('Category').selectOption(kind);
    await page.getByLabel('Title', { exact: true }).fill(title);
    if (kind !== 'announcement') await page.locator('input[name=date]').fill(today);
    if (kind === 'lecture') await page.getByLabel('Repeat weekly until (optional)').fill(nextWeek);
    await page.getByRole('button', { name: 'Publish to cohort' }).click();
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }

  const student = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await logIn(student, 'DEMO-STUDENT', 'fictional-activation-code');
  for (const title of ['Class notice', 'Weekly anatomy', 'Anatomy worksheet']) {
    await expect(student.getByText(title, { exact: true })).toBeVisible();
  }
  await student.getByRole('link', { name: 'Open full schedule' }).click();
  await expect(student.getByText('Anatomy worksheet', { exact: true })).toBeVisible();
  await student.getByRole('link', { name: 'Next week' }).click();
  await expect(student.getByText('Weekly anatomy', { exact: true })).toBeVisible();
  await expect(student.getByText('Anatomy worksheet', { exact: true })).toHaveCount(0);
  await student.getByRole('link', { name: 'Today' }).click();
  await student.getByLabel('Title', { exact: true }).fill('Private study appointment');
  await student.locator('input[name=date]').fill(today);
  await student.getByRole('button', { name: 'Add private event' }).click();
  await expect(student.getByText('Private study appointment')).toBeVisible();
  await student.getByRole('button', { name: 'Sign out' }).click();
  await logIn(student, 'DEMO-STUDENT');
  await expect(student.getByText('Private study appointment')).toBeVisible();
  await student.goto('/admin/schedule');
  await expect(student).toHaveURL(/\/planner$/);

  const other = await browser.newPage();
  await logIn(other, 'DEMO-OTHER');
  for (const title of ['Class notice', 'Weekly anatomy', 'Anatomy worksheet', 'Private study appointment']) {
    await expect(other.getByText(title, { exact: true })).toHaveCount(0);
  }
  await other.goto('/schedule');
  await expect(other.getByText('Weekly anatomy', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Unpublish Anatomy worksheet' }).click();
  await student.reload();
  await expect(student.getByText('Anatomy worksheet', { exact: true })).toHaveCount(0);
  await other.close();
  await student.close();
});
