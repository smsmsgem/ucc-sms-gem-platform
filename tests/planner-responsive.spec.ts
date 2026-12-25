import { expect, test } from '@playwright/test';

test('planner pages fit mobile and desktop and login uses the planner palette', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Forgot password?' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Activate an invited account' })).toHaveCount(0);
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.locator('#onboardSkip').or(page.locator('#closeDaily')).waitFor();
  if (await page.locator('#onboardSkip').isVisible()) await page.locator('#onboardSkip').click();
  await page.locator('#closeDaily').click();
  const routes = ['dashboard','academicworld','classes','academics','notebook','library','subjects','learning','assignments','study','progress','cases','calendar','secretary','tasks','visualboard','examtracker','attendance','countdown','weaktopics','practicallog','performance','revision','resources','guide','settings','goals','finance','youtube','weekend','backup'];
  for (const width of [390,768,1440]) {
    await page.setViewportSize({width,height:900});
    for (const palette of ['Blue', 'Midnight Blue']) {
      await page.getByRole('button', { name: 'Choose theme' }).click();
      await page.getByRole('radio', { name: palette, exact: true }).check();
      await page.getByRole('button', { name: 'Close themes' }).click();
      for (const route of routes) {
        await page.evaluate(`page=${JSON.stringify(route)};render();`);
        await expect(page.locator('#view')).not.toBeEmpty();
        await expect(page.getByRole('heading', { name: 'This page could not be displayed' })).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), palette + ' ' + route + ' at ' + width).toBeLessThanOrEqual(width);
      }
    }
  }
});
