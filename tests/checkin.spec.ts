import { expect, test } from '@playwright/test';

test('login check-in is compact, palette-aware and keeps meeting and task actions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#onboardSkip').or(page.locator('#closeDaily')).waitFor();
  if (await page.locator('#onboardSkip').isVisible()) await page.locator('#onboardSkip').click();
  const checkin = page.getByRole('dialog', { name: 'Daily check-in', exact: true });
  await expect(checkin).toBeVisible();
  // Demo accounts can have sample planner records. Establish the empty state explicitly.
  await page.evaluate('db.events=[]; db.academicEvents=[]; db.tasks=[]; db.dayTodos=[]; db.assignmentItems=[]; dailyBriefing();');
  await expect(checkin).toContainText('No meeting scheduled');
  await expect(checkin).toContainText('No pending tasks');
  await expect(checkin).not.toContainText(/Good morning|Good afternoon|Good evening|Future Dr|Let’s get you ready/);
  await page.getByRole('button', { name: 'Later', exact: true }).click();
  await expect(checkin).toBeHidden();
  await page.evaluate(`
    db.events = [{id:'checkin-meeting',title:'Fictional case discussion',date:isoToday(),time:'14:00',role:'Chairperson'}];
    db.tasks = [{id:'checkin-research',title:'Read the case notes',due:isoToday(),done:false},{id:'checkin-done',title:'Already completed',done:true}];
    db.dayTodos = [{id:'checkin-todo',title:'Prepare discussion points',date:isoToday(),done:false}];
    db.assignmentItems = [{id:'checkin-assignment',title:'Review learning objectives',due:isoToday(),status:'Not started'},{id:'checkin-later',title:'Plan next week',due:'2099-01-01',status:'Not started'}];
  `);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const palette of ['Blue', 'Teal', 'Lavender', 'Midnight Blue', 'Deep Teal', 'Charcoal']) {
      await page.getByRole('button', { name: 'Choose theme' }).click();
      await page.getByRole('radio', { name: palette, exact: true }).check();
      await page.getByRole('button', { name: 'Close themes' }).click();
      await page.evaluate('dailyBriefing()');
      await expect(checkin).toBeVisible();
      await expect(checkin).toContainText('Fictional case discussion');
      await expect(checkin).toContainText('Chairperson');
      await expect(checkin.locator('li')).toHaveCount(3);
      await expect(checkin).toContainText('Read the case notes');
      await expect(checkin).toContainText('Prepare discussion points');
      await expect(checkin).toContainText('Review learning objectives');
      await expect(checkin).not.toContainText('Already completed');
      const background = await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--app-surface').trim());
      const expectedRgb = background.match(/\w\w/g)!.map(pair => parseInt(pair, 16));
      await expect(checkin).toHaveCSS('background-color', `rgb(${expectedRgb.join(', ')})`);
      const box = (await checkin.boundingBox())!;
      expect(box.width).toBeLessThanOrEqual(440);
      expect(box.height).toBeLessThan(620);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await checkin.getByRole('button', { name: 'Hear briefing', exact: true }).evaluate(el => typeof (el as HTMLButtonElement).onclick)).toBe('function');
      if (width === 390 && palette === 'Teal') await page.screenshot({ path: '/tmp/mms-checkin-light.png' });
      if (width === 390 && palette === 'Midnight Blue') await page.screenshot({ path: '/tmp/mms-checkin-dark.png' });
      await page.getByRole('button', { name: 'Close check-in' }).click();
    }
  }
  await page.evaluate('dailyBriefing()');
  await checkin.getByRole('button', { name: 'Open briefing', exact: true }).click();
  await expect(checkin).toBeHidden();
  await expect(page.locator('#modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate('dailyBriefing()');
  await checkin.getByRole('button', { name: 'View tasks (4)', exact: true }).click();
  await expect(checkin).toBeHidden();
  await expect(page.locator('#navTitle')).toHaveText('My day to-do');
  expect(errors).toEqual([]);
});
