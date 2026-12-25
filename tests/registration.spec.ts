import { expect, test, type Page } from '@playwright/test';

const password = 'Fictional classroom only!';

async function register(page: Page, index: string, name: string) {
  await page.goto('/register');
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Phone number').fill('+1 202 555 0101');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Level or cohort').selectOption('gem-250');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
}

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function activate(page: Page, index: string) {
  await page.goto('/activate');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Activation code').fill('fictional-activation-code');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Activate account' }).click();
}

test('student auto-approval, normalized sign-in, and index uniqueness', async ({ page }) => {
  await register(page, 'sm/gem/00/0042', 'Fictional Automatic Student');
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
  await expect(page.getByRole('heading', { name: 'Welcome, Fictional Automatic Student' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await register(page, 'SMGEM000042', 'Fictional Duplicate Student');
  await expect(page.getByText(/registration could not be completed/)).toBeVisible();
  await signIn(page, 'SMGEM000042');
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/admin/roster');
  await expect(page).toHaveURL(/\/planner$/);
});

test('manual review is cohort-scoped and privileged invitations are private', async ({ page, browser }) => {
  test.setTimeout(60000);
  await register(page, 'SM/SMS/00/0043', 'Fictional Manual Student');
  await expect(page).toHaveURL(/\/pending$/);
  await page.goto('/previous-dashboard');
  await expect(page).toHaveURL(/\/pending$/);

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const admin = await context.newPage();
  await signIn(admin, 'DEMO-ADMIN');
  await expect(admin).toHaveURL(/\/planner$/);
  await admin.locator('#onboardSkip').or(admin.locator('#closeDaily')).waitFor();
  if (await admin.locator('#onboardSkip').isVisible()) await admin.locator('#onboardSkip').click();
  await admin.locator('#closeDaily').click();
  await admin.locator('#menuBtn').click();
  await admin.getByRole('link', { name: 'Admin Console' }).click();
  await admin.getByRole('button', {name:'Toggle menu',exact:true}).click();
  await admin.getByRole('link', { name: 'Student roster', exact: true }).click();
  await expect(admin.getByRole('heading', { name: 'Student roster' })).toBeVisible();
  await expect(admin.getByText('Fictional Manual Student')).toHaveCount(0);
  await admin.getByRole('button', {name:'Toggle menu',exact:true}).click();
  await admin.getByRole('button', { name: 'Sign out' }).click();

  await register(admin, 'SM/SMS/00/0089', 'Fictional Public Claim');
  await expect(admin.getByText(/registration could not be completed/)).toBeVisible();
  await activate(admin, 'SM/GEM/00/0090');
  await expect(admin.getByText('Check your details and try again later.')).toBeVisible();
  await activate(admin, 'SMSMS000089');
  await expect(admin).toHaveURL(/\/planner$/);
  await admin.locator('#onboardSkip').or(admin.locator('#closeDaily')).waitFor();
  if (await admin.locator('#onboardSkip').isVisible()) await admin.locator('#onboardSkip').click();
  await admin.locator('#closeDaily').click();
  await admin.locator('#menuBtn').click();
  await admin.getByRole('link', { name: 'Admin Console' }).click();
  await admin.getByRole('button', {name:'Toggle menu',exact:true}).click();
  await admin.getByRole('link', { name: 'Student roster', exact: true }).click();
  await expect(admin.getByText('Platform administration', {exact:true})).toBeVisible();
  await admin.getByRole('button', { name: 'Approve Fictional Manual Student' }).click();
  await expect(admin.getByRole('row', { name: /Fictional Manual Student/ })).toContainText('Active');
  await page.reload();
  await expect(page).toHaveURL(/\/planner$/);

  await admin.getByRole('button', {name:'Toggle menu',exact:true}).click();
  await admin.getByRole('button', { name: 'Sign out' }).click();
  await activate(admin, 'SM/SMS/00/0089');
  await expect(admin.getByText('Check your details and try again later.')).toBeVisible();
  await signIn(admin, 'SM/SMS/00/0089');
  await expect(admin).toHaveURL(/\/planner$/);
  await admin.locator('#onboardSkip').or(admin.locator('#closeDaily')).waitFor();
  if (await admin.locator('#onboardSkip').isVisible()) await admin.locator('#onboardSkip').click();
  await admin.locator('#closeDaily').click();
  await admin.locator('#menuBtn').click();
  await admin.getByRole('link', { name: 'Admin Console' }).click();
  await admin.getByRole('button', {name:'Toggle menu',exact:true}).click();
  await admin.getByRole('link', { name: 'Student roster', exact: true }).click();
  await expect(admin.getByText('Platform administration', {exact:true})).toBeVisible();
  await admin.getByRole('button',{name:'Toggle menu',exact:true}).click();
  await admin.getByRole('link', { name: 'Student Workspace' }).click();
  await expect(admin).toHaveURL(/\/planner$/);
  await context.close();
});
