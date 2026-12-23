import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name:'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
}

test('assigned PBL members advance cases and export minutes', async ({ page, browser }) => {
  test.setTimeout(45_000);
  await signIn(page, 'DEMO-ADMIN');
  await page.goto('/admin/groups');
  await page.getByLabel('Group name').fill('Fictional Group One');
  await page.getByRole('button', { name:'Create group' }).click();
  await page.getByText('Fictional Group One', { exact:true }).click();
  for (const [index,name] of [['DEMO-PBL','Demo PBL Student'], ['DEMO-PEER','Demo PBL Peer']]) {
    await page.getByLabel('Student index').fill(index);
    await page.getByRole('button', { name:'Assign student' }).click();
    await expect(page.getByText(name, { exact:true })).toBeVisible();
  }
  const student = await browser.newPage();
  await signIn(student, 'DEMO-PBL');
  await student.goto('/pbl');
  await student.getByRole('link', { name:'Fictional Group One' }).click();
  await expect(student.getByRole('heading', { name:'Fictional Group One' })).toBeVisible();
  const groupUrl = student.url();
  await student.getByLabel('Case title').fill('Fictional class case');
  await student.getByLabel('Opening summary').fill('Identify what the group needs to investigate.');
  await student.getByRole('button', { name:'Open case' }).click();
  await student.getByText('Fictional class case', { exact:true }).click();
  await student.getByLabel('Case stage').selectOption('review');
  await student.getByRole('button', { name:'Update stage' }).click();
  await expect(student.getByText(/Group review/).first()).toBeVisible();
  await student.getByLabel('Entry type').selectOption('minutes');
  await student.getByLabel('Entry title').fill('First group minutes');
  await student.locator('select[name=case]').selectOption({ label:'Fictional class case' });
  await student.getByLabel('Details').fill('Members agreed on two learning objectives.');
  await student.getByRole('button', { name:'Add group entry' }).click();
  await expect(student.getByText('Saved.', { exact:true }).last()).toBeVisible();

  const peer = await browser.newPage();
  await signIn(peer, 'DEMO-PEER');
  await peer.goto(groupUrl);
  await peer.getByText('Fictional class case', { exact:true }).click();
  await expect(peer.getByText('First group minutes', { exact:true })).toBeVisible();
  const exportResponse = await peer.request.get(groupUrl + '/minutes');
  expect(await exportResponse.text()).toContain('Members agreed on two learning objectives.');

  const other = await browser.newPage();
  await signIn(other, 'DEMO-OTHER');
  await other.goto(groupUrl);
  await expect(other.getByRole('heading', { name:'Fictional Group One' })).toHaveCount(0);
  expect((await other.request.get(groupUrl + '/minutes')).status()).toBe(404);
  await Promise.all([student.close(), peer.close(), other.close()]);
});
