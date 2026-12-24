import { expect, test } from '@playwright/test';

test('legacy backup previews private records and the install shell keeps private pages out of cache', async ({ page,context }) => {
  test.setTimeout(45_000);
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-PEER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/previous-dashboard');
  await page.goto('/workspace/backup');

  const data = {
    format:'ucc-sms-backup',version:2,
    data:{ profile:{name:'Different default owner'},notebook:[{ title:'Original planner note', content:'<p>Fictional note</p>' }],
      tasks:[{title:'Fictional legacy task',done:false}]},
    libraryFiles:[{name:'skipped.pdf',dataURL:'data:application/pdf;base64,AA=='}],
  };
  await page.getByLabel('Choose backup file').setInputFiles({
    name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByText('1 planner entry and 1 personal task found.')).toBeVisible();
  await expect(page.getByText(/1 file attachment will be skipped/)).toBeVisible();
  await page.getByLabel('These records belong to me. Add them to my account.').check();
  await page.getByRole('button',{name:'Restore backup'}).click();
  await expect(page.getByText('Added 2 records.')).toBeVisible();
  await page.goto('/workspace/notes');
  await expect(page.getByText('Original planner note',{exact:true})).toBeVisible();
  await expect(page.getByText('Different default owner')).toHaveCount(0);

  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect(page.getByText('Original planner note',{exact:true})).toBeVisible();
  const paths = await page.evaluate(async () => {
    const cache = await caches.open('saint-alice-static-v2');
    return (await cache.keys()).map(request => new URL(request.url).pathname);
  });
  expect(paths).toContain('/saint-alice-offline.html');
  expect(paths.some(path => path.startsWith('/workspace'))).toBe(false);
  await context.setOffline(true);
  await page.goto('/previous-dashboard');
  await expect(page.getByRole('heading',{name:'Connection interrupted'})).toBeVisible();
  await expect(page.getByText('Fictional legacy task')).toHaveCount(0);
  await context.setOffline(false);
  await expect(page.getByRole('heading', {name:'Welcome, Demo PBL Peer'})).toBeVisible({ timeout: 15_000 });
});
