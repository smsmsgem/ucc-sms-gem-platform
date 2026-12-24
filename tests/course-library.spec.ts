import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, index: string) {
  await page.goto('/login');
  await page.getByLabel('Index number').fill(index);
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name:'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
}

test('class materials and private file access stay scoped', async ({ page, browser }) => {
  test.setTimeout(45_000);
  await signIn(page,'DEMO-ADMIN');
  await page.goto('/admin/courses');
  await page.getByLabel('Module', { exact:true }).fill('Foundations');
  await page.getByLabel('Course name').fill('Fictional Physiology');
  await page.getByRole('button', { name:'Create course' }).click();
  await page.getByRole('link', { name:'Fictional Physiology' }).click();
  await expect(page.getByRole('heading', { name:'Fictional Physiology' })).toBeVisible();
  const course = page.url();
  await page.getByLabel('Visibility').selectOption('cohort');
  await page.getByLabel('Material title').fill('Published course guide');
  await page.getByLabel('Attachment (optional)').setInputFiles({
    name:'guide.pdf', mimeType:'application/pdf', buffer:Buffer.from('%PDF-1.4\nFictional test guide\n%%EOF'),
  });
  await page.getByRole('button', { name:'Save material' }).click();
  await expect(page.getByText('Published course guide', { exact:true })).toBeVisible();

  const student = await browser.newPage();
  await signIn(student,'DEMO-PBL');
  await student.goto(course);
  await student.getByText('Published course guide', { exact:true }).click();
  const shared = await student.getByRole('link', { name:'Download guide.pdf' }).getAttribute('href');
  expect((await student.request.get(new URL(shared!,course).href)).ok()).toBeTruthy();
  await student.getByLabel('Material title').fill('Private reading');
  await student.getByLabel('Attachment (optional)').setInputFiles({
    name:'private.pdf', mimeType:'application/pdf', buffer:Buffer.from('%PDF-1.4\nFictional private material\n%%EOF'),
  });
  await student.getByRole('button', { name:'Save material' }).click();
  await student.getByText('Private reading', { exact:true }).click();
  await student.getByLabel('Reading progress (%)').fill('60');
  await student.getByRole('button', { name:'Save progress' }).click();
  await student.reload();
  await student.getByText('Private reading', { exact:true }).click();
  await expect(student.getByLabel('Reading progress (%)')).toHaveValue('60');
  const privateFile = await student.getByRole('link', { name:'Download private.pdf' }).getAttribute('href');

  const png = await student.evaluate(() => {
    const image = document.createElement('canvas');
    image.width = 160;
    image.height = 120;
    const drawing = image.getContext('2d')!;
    drawing.fillStyle = 'white';
    drawing.fillRect(0,0,160,120);
    return image.toDataURL('image/png').split(',')[1];
  });
  await student.getByLabel('Category').selectOption('diagram');
  await student.getByLabel('Material title').fill('Private study diagram');
  await student.getByLabel('Attachment (optional)').setInputFiles({
    name:'diagram.png', mimeType:'image/png', buffer:Buffer.from(png,'base64'),
  });
  await student.getByRole('button', { name:'Save material' }).click();
  await student.getByText('Private study diagram', { exact:true }).click();
  await student.getByRole('link', { name:'Annotate diagram' }).click();
  await expect(student.getByRole('button', { name:'Save annotations' })).toBeEnabled();
  await student.getByRole('button', { name:/^label$/i }).click();
  await student.getByLabel('Label text').fill('Study area');
  await student.getByLabel('Diagram annotation surface').click({ position:{x:30,y:30} });
  await student.getByRole('button', { name:'Save annotations' }).click();
  await expect(student.getByText('Annotations saved.')).toBeVisible();
  await student.reload();
  await expect(student.getByRole('button', { name:'Undo last mark' })).toBeEnabled();
  const [diagram] = await Promise.all([
    student.waitForEvent('download'), student.getByRole('button', { name:'Download annotated image' }).click(),
  ]);
  expect(diagram.suggestedFilename()).toBe('saint-alice-annotated-diagram.png');

  const other = await browser.newPage();
  await signIn(other,'DEMO-OTHER');
  expect((await other.request.get(new URL(shared!,course).href)).status()).toBe(404);
  expect((await page.request.get(new URL(privateFile!,course).href)).status()).toBe(404);
  await Promise.all([student.close(),other.close()]);
});
