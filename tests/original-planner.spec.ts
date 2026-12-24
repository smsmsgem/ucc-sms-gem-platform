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
  if (await page.locator('#menuBtn').getAttribute('aria-expanded') === 'false') await page.locator('#menuBtn').click();
  await page.locator('#sidebar button[data-page="notebook"]').click();
  await expect(page.locator('#navTitle')).toHaveText('Class Notebook');
}

test('the signed-in ZIP planner runs and keeps notes private on the same browser', async ({ page }) => {
  await page.goto('/planner');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, 'DEMO-OTHER');
  expect((await page.request.get('/planner/icon-192.png')).ok()).toBeTruthy();
  expect((await page.request.get('/planner/sw.js')).status()).toBe(404);
  await expect(page.locator('#sidebar .side-foot')).toHaveCount(0);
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

  if (await page.locator('#menuBtn').getAttribute('aria-expanded') === 'false') await page.locator('#menuBtn').click();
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
    await expect(page.locator('.mobile-dock')).toBeVisible();
    await expect(page.locator('.mobile-dock button')).toHaveCount(5);
    await expect(page.locator('.crumb')).toBeHidden();
    await expect(page.locator('.home-hero h1')).toContainText('Hi,');
    await page.getByRole('button', { name: 'Choose theme' }).click();
    await page.getByRole('radio', { name: 'Midnight', exact: true }).check();
    await page.getByRole('button', { name: 'Close themes' }).click();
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
    await page.locator('.mobile-dock button[data-page="pbl"]').click();
    await expect(page.locator('#navTitle')).toContainText(/PBL/i);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally {
    await context.close();
  }
});

test('six palettes style real surfaces, preserve edits and survive navigation and reload', async ({ page }) => {
  await signIn(page, 'DEMO-OTHER');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const expected = {
    Blue: ['blue', 'light', 'rgb(244, 247, 252)', 'rgb(255, 255, 255)'],
    Teal: ['teal', 'light', 'rgb(241, 248, 246)', 'rgb(255, 255, 255)'],
    Lavender: ['lavender', 'light', 'rgb(247, 245, 252)', 'rgb(255, 255, 255)'],
    Midnight: ['midnight', 'dark', 'rgb(16, 23, 37)', 'rgb(25, 35, 54)'],
    'Deep teal': ['forest', 'dark', 'rgb(11, 29, 27)', 'rgb(20, 45, 41)'],
    Charcoal: ['charcoal', 'dark', 'rgb(25, 26, 32)', 'rgb(36, 38, 45)'],
  };
  for (const [name, [palette, mode, background, surface]] of Object.entries(expected)) {
    await page.getByRole('button', { name: 'Choose theme' }).click();
    await expect(page.locator('#themeDialog fieldset')).toHaveCount(2);
    await page.getByRole('radio', { name, exact: true }).check();
    await page.getByRole('button', { name: 'Close themes' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-palette', palette);
    await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
    await expect(page.locator('body')).toHaveCSS('background-color', background);
    await expect(page.locator('.home-card').first()).toHaveCSS('background-color', surface);
    await page.locator('#sidebar button[data-page="notebook"]').click();
    await page.locator('#noteTitle').fill('Unsaved fictional note');
    await page.getByRole('button', { name: 'Choose theme' }).click();
    await page.getByRole('radio', { name, exact: true }).check();
    await page.getByRole('button', { name: 'Close themes' }).click();
    await expect(page.locator('#noteTitle')).toHaveValue('Unsaved fictional note');
    await expect(page.locator('#noteTitle')).toHaveCSS('background-color', surface);
    const contrast = await page.locator('#noteTitle').evaluate(el => {
      const style = getComputedStyle(el);
      const luminance = (color: string) => {
        const values = color.match(/\d+/g)!.slice(0, 3).map(value => {
          const channel = Number(value) / 255;
          return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        });
        return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
      };
      const a = luminance(style.color), b = luminance(style.backgroundColor);
      return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    });
    expect(contrast, name + ' input text contrast').toBeGreaterThanOrEqual(4.5);
    await page.locator('#sidebar button[data-page="dashboard"]').click();
    await expect(page.locator('body')).toHaveCSS('background-color', background);
  }
  await page.reload();
  await dismissIntro(page);
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'charcoal');
  await page.locator('#sidebar button[data-page="settings"]').click();
  await expect(page.getByLabel('Interface style')).toHaveCount(0);
  await page.locator('.appearance-settings').getByRole('radio', { name: 'Teal', exact: true }).check();
  await page.locator('#sidebar button[data-page="dashboard"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'teal');
  await expect(page.locator('.word-pronunciation')).toContainText(/^\(.+\)$/);
  await expect(page.locator('.medical-word-card h3 .word-pronunciation')).toBeVisible();
  await expect(page.locator('.medical-word-card')).toHaveCSS('background-image', 'none');
  for (const image of await page.locator('.home-photo').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  expect(errors).toEqual([]);
});

test('grouped navigation collapses on desktop and opens on tablets; profile remains accessible', async ({ page }) => {
  await signIn(page, 'DEMO-ADMIN');
  await expect(page.locator('#sidebar .nav-section')).toHaveCount(3);
  await expect(page.locator('#sidebar .nav-section button')).toHaveCount(9);
  await expect(page.locator('#menuBtn')).toBeHidden();
  await page.getByRole('button', { name: 'Close menu', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => page.locator('.main').evaluate(el => Math.round(el.getBoundingClientRect().left))).toBe(0);
  await page.reload();
  await dismissIntro(page);
  await expect(page.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Toggle sidebar' }).click();
  const profile = page.getByRole('button', { name: 'Profile', exact: true });
  const admin = page.getByRole('link', { name: 'Admin Console', exact: true });
  expect((await profile.boundingBox())!.y).toBeLessThan((await admin.boundingBox())!.y);
  await profile.click();
  await page.getByLabel('Preferred name', { exact: true }).fill('Fictional');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Profile saved.');
  await page.locator('#sidebar button[data-page="dashboard"]').click();
  await expect(page.locator('.home-hero h1')).toHaveText('Hi, Fictional');
  await page.screenshot({ path: '/tmp/mms-home-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.getByRole('button', { name: 'Toggle sidebar' }).click();
  await expect(page.getByRole('dialog', { name: 'Navigation', exact: true })).toBeVisible();
  await expect(page.locator('#menuBtn')).toBeHidden();
  await page.getByRole('button', { name: 'Close menu', exact: true }).click();
  await expect(page.locator('#menuBtn')).toBeVisible();
  await page.locator('#menuBtn').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '/tmp/mms-home-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Choose theme' }).click();
  await page.getByRole('radio', { name: 'Midnight', exact: true }).check();
  await page.screenshot({ path: '/tmp/mms-theme-picker.png' });
  await page.getByRole('button', { name: 'Close themes' }).click();
  await page.screenshot({ path: '/tmp/mms-home-dark.png', fullPage: true });
  await page.getByRole('button', { name: 'More navigation' }).click();
  await page.getByRole('button', { name: 'Tasks & deadlines', exact: true }).click();
  await page.getByRole('button', { name: 'Assignments & exams', exact: true }).click();
  await expect(page.locator('#navTitle')).toHaveText('Assignments & exams');
  await expect(page.locator('#sidebar button[data-page="daytodo"]')).toHaveAttribute('aria-current', 'page');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});


test('photograph cards expose clear bottom actions and the headers align', async ({ page }) => {
  await signIn(page, 'DEMO-ADMIN');
  const admin = page.getByRole('link', { name: 'Admin Console', exact: true });
  await expect(admin.locator('.admin-emblem')).toContainText('🛡');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const header = (await page.locator('.topbar').boundingBox())!;
    expect(header.height).toBe(64);
    if (width === 390) await page.locator('#menuBtn').click();
    await expect(page.locator('#menuBtn')).toBeHidden();
    const brand = (await page.locator('#sidebar .brand').boundingBox())!;
    expect(Math.round(brand.y + brand.height)).toBe(Math.round(header.y + header.height));
    await page.getByRole('button', { name: 'Close menu', exact: true }).click();
    await expect(page.locator('#menuBtn')).toBeVisible();
    const cards = page.locator('.photo-card');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      const overlay = await card.evaluate(el => getComputedStyle(el, '::before').backgroundImage);
      expect(overlay).toContain('linear-gradient');
      await expect(card.locator('h2')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(card.locator('.photo-card-details')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(card.locator('h2')).toHaveCSS('border-radius', '0px');
      await expect(card.locator('.photo-card-action')).toHaveCSS('border-radius', '999px');
      await expect(card.locator('.home-photo')).toHaveCSS('opacity', '1');
      await expect(card.locator('.home-photo')).toHaveCSS('filter', 'none');
      await expect(card.locator('.surface-head')).toHaveCount(0);
      const details = (await card.locator('.photo-card-details').boundingBox())!;
      const action = (await card.locator('.photo-card-action').boundingBox())!;
      expect(action.y).toBeGreaterThanOrEqual(details.y + details.height);
      await expect(card.locator('.photo-card-action [aria-hidden]')).toHaveText('→');
    }
    await expect(page.getByRole('button', { name: 'Add an activity', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add a task', exact: true })).toHaveCount(0);
    await expect(page.locator('.home-pbl').getByRole('button', { name: 'View all', exact: true })).toHaveCount(0);
    await expect(page.locator('.home-pbl').getByRole('button', { name: 'Open PBL', exact: true })).toBeVisible();
    for (const palette of ['Blue', 'Teal', 'Lavender', 'Midnight', 'Deep teal', 'Charcoal']) {
      await page.getByRole('button', { name: 'Choose theme' }).click();
      await page.getByRole('radio', { name: palette, exact: true }).check();
      await page.getByRole('button', { name: 'Close themes' }).click();
      const colours = await page.locator('html').evaluate(el => {
        const style = getComputedStyle(el);
        const rgb = (name: string) => 'rgb(' + style.getPropertyValue(name).trim().match(/\w\w/g)!.map(pair => parseInt(pair, 16)).join(', ') + ')';
        return { text: rgb('--app-text'), accent: rgb('--app-accent'), soft: rgb('--app-soft') };
      });
      for (const card of await cards.all()) {
        await expect(card.locator('h2')).toHaveCSS('color', colours.text);
        await expect(card.locator('.photo-card-action')).toHaveCSS('color', colours.accent);
        await expect(card.locator('.photo-card-action')).toHaveCSS('background-color', colours.soft);
      }
      if (width === 390 && palette === 'Teal') await page.screenshot({ path: '/tmp/mms-cards-light-gradient.png', fullPage: true });
      if (width === 390 && palette === 'Midnight') await page.screenshot({ path: '/tmp/mms-cards-dark-gradient.png', fullPage: true });
    }
  }
  await page.screenshot({ path: '/tmp/mms-photo-cards-mobile.png', fullPage: true });
  await page.locator('.home-grid .photo-card').first().getByRole('button', { name: 'View all', exact: true }).click();
  await expect(page.locator('#navTitle')).toHaveText('My timetable');
  await page.locator('.mobile-dock button[data-page="dashboard"]').click();
  await page.locator('.home-grid .photo-card').nth(1).getByRole('button', { name: 'View all', exact: true }).click();
  await expect(page.locator('#navTitle')).toHaveText('My day to-do');
  await page.locator('.mobile-dock button[data-page="dashboard"]').click();
  await page.locator('.home-pbl').getByRole('button', { name: 'Open PBL', exact: true }).click();
  await expect(page.locator('#navTitle')).toHaveText('PBL Centre');
});
