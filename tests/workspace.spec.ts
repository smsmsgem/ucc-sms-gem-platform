import { expect, test, type Page } from '@playwright/test';
import { tools, workspaceGroups } from '../lib/workspace';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
}

test('planner directory, private entries, editing and backup', async ({ page, browser }) => {
  await signIn(page, 'DEMO-OTHER');
  await page.getByRole('link', { name: 'Workspace', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your workspace' })).toBeVisible();
  for (const { title } of tools.values()) await expect(page.getByRole('link', { name: title, exact: true })).toHaveCount(1);
  for (const { name } of workspaceGroups) await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Class notebook' }).click();
  await page.getByLabel('Note title').fill('Fictional physiology note');
  await page.getByLabel('Note text').fill('Review the cell physiology lecture.');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(page.getByText('Fictional physiology note')).toBeVisible();
  await page.getByText('Fictional physiology note').click();
  await expect(page.getByRole('paragraph').filter({ hasText: 'Review the cell physiology lecture.' })).toBeVisible();
  await page.getByText('Edit entry').click();
  await page.getByRole('listitem').getByLabel('Note title').fill('Fictional revised note');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Fictional revised note')).toBeVisible();

  const response = await page.request.get('/workspace/export');
  expect(response.ok()).toBeTruthy();
  const backup = await response.json();
  expect(backup.entries[0]).toMatchObject({ tool: 'notes', title: 'Fictional revised note' });
  backup.tasks.push({ title: 'Fictional restored task', completed: false });
  await page.goto('/workspace/backup');
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'workspace.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.getByLabel('These records belong to me. Add them to my account.').check();
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await expect(page.getByText('Added 1 record.')).toBeVisible();

  await page.goto('/previous-dashboard');
  await expect(page.getByText('Fictional restored task')).toBeVisible();

  const isolated = await browser.newPage();
  await signIn(isolated, 'DEMO-ADMIN');
  await isolated.goto('/workspace/notes');
  await expect(isolated.getByText('Fictional revised note')).toHaveCount(0);
  await isolated.close();
});
