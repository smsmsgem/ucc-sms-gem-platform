import { expect, test, type Page } from '@playwright/test';

const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Accra',dateStyle:'short'}).format();
async function signIn(page: Page, index:string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
}

test('private assignment completion, resits, attendance and recurring payments', async ({ page,browser }) => {
  test.setTimeout(45_000);
  await signIn(page,'DEMO-ADMIN');
  await page.goto('/admin/schedule');
  await page.getByLabel('Category').selectOption('assignment');
  await page.getByLabel('Title',{exact:true}).fill('Fictional academic assignment');
  await page.locator('input[name=date]').fill(date);
  await page.getByRole('button',{name:'Publish to cohort'}).click();
  await expect(page.getByText('Fictional academic assignment',{exact:true})).toBeVisible();

  const student = await browser.newPage();
  await signIn(student,'DEMO-PBL');
  await student.goto('/progress');
  await student.getByRole('button',{name:'Complete Fictional academic assignment'}).click();
  await expect(student.getByText('1 of 1 completed')).toBeVisible();
  await student.getByLabel('Assessment').fill('Fictional semester exam');
  await student.getByLabel('Result date').fill(date);
  await student.getByLabel('Score',{exact:true}).fill('30');
  await student.getByLabel('Maximum score').fill('100');
  await student.getByRole('button',{name:'Save result'}).click();
  await expect(student.getByText('30.0%',{exact:true})).toBeVisible();
  await student.getByText('Fictional semester exam',{exact:true}).click();
  await student.getByLabel('Resit date',{exact:true}).fill(date);
  await student.getByLabel('Resit score').fill('70');
  await student.getByRole('button',{name:'Record resit outcome'}).click();
  await expect(student.getByText('70.0%',{exact:true})).toBeVisible();

  await student.getByLabel('Session',{exact:true}).fill('Fictional anatomy lab');
  await student.getByLabel('Session date').fill(date);
  await student.getByRole('button',{name:'Save attendance'}).click();
  await expect(student.getByText('1 of 1 counted sessions attended')).toBeVisible();
  await student.getByLabel('Expense',{exact:true}).fill('Fictional monthly dues');
  await student.getByLabel('Amount (GHS)').fill('30');
  await student.getByLabel('Payment due').fill(date);
  await student.getByLabel('Repeat monthly').check();
  await student.getByRole('button',{name:'Save expense'}).click();
  await student.getByRole('button',{name:'Record payment for Fictional monthly dues'}).click();
  const expense = student.getByRole('listitem').filter({hasText:'Fictional monthly dues'});
  await expect(expense).not.toContainText(date);
  await page.goto('/progress');
  await expect(page.getByText('0 of 1 completed')).toBeVisible();
  await expect(page.getByText('Fictional semester exam')).toHaveCount(0);
  await expect(page.getByText('Fictional monthly dues')).toHaveCount(0);
  await student.close();
});
