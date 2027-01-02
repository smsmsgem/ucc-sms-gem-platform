import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

test('inline notebook ink saves independently of typing and survives re-opening', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  const daily = page.locator('#closeDaily');
  await expect(daily).toBeVisible();
  await daily.click();
  await page.locator('#sidebar button[data-page="notebook"]').click();
  await page.locator('#noteTitle').fill('Digital ink lecture');
  await page.locator('.rich-editor[data-save="classnote_draft"]').fill('Typed notes retained');
  await page.getByRole('button', { name: 'Handwriting', exact: true }).click();
  const canvas = page.locator('.ink-canvas');
  await expect(canvas).toBeVisible();
  const scroll = page.locator('.ink-scroll');
  await scroll.scrollIntoViewIfNeeded();
  const box = await scroll.boundingBox();
  if (!box) throw new Error('Canvas has no bounds');
  await page.mouse.move(box.x + 45, box.y + 45);
  await page.mouse.down();
  await page.mouse.move(box.x+130, box.y+75, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator('.ink-status')).toHaveText('Saved on this device');
  // Exercise the complete correction/insertion workflow with a mocked provider response.
  // This does not claim real handwriting recognition accuracy.
  await page.route('**/api/notebook/recognize',async route=>{
    if(route.request().method()==='GET')await route.fulfill({json:{enabled:true}});
    else {
      expect(route.request().postDataJSON().consent).toBe(true);
      expect(route.request().postDataJSON().image.length).toBeGreaterThan(0);
      await route.fulfill({json:{text:'Cardac cycle'}});
    }
  });
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Convert to text',exact:true}).click();
  const review = page.getByRole('textbox',{name:'Review recognised handwriting'});
  await expect(review).toHaveValue('Cardac cycle');
  await review.fill('Cardiac cycle');
  await page.getByRole('button',{name:'Insert into paper page',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Object text',exact:true})).toHaveValue('Cardiac cycle');
  await page.getByRole('button',{name:'Close review',exact:true}).click();
  await page.getByRole('button',{name:'Done editing',exact:true}).click();
  await page.unroute('**/api/notebook/recognize');
  await page.getByRole('button', { name: 'Text box', exact: true }).click();
  await page.getByRole('textbox', { name: 'Object text', exact: true }).fill('Cardiac cycle: ventricular filling');
  await page.getByLabel('Object font', { exact: true }).selectOption('Georgia');
  await expect(page.getByRole('textbox', { name: 'Object text', exact: true })).toHaveValue('Cardiac cycle: ventricular filling');
  await page.getByRole('button', { name: 'Done editing' }).click();
  await page.getByRole('button', { name: 'Diagram box', exact: true }).click();
  await page.getByRole('textbox', { name: 'Object text', exact: true }).fill('Left ventricle');
  await page.getByRole('button', { name: 'Done editing' }).click();
  await page.getByRole('button', { name: '+ Page', exact: true }).click();
  await expect(page.locator('.ink-count')).toHaveText('Page 2 of 2');
  await page.context().setOffline(true);
  await page.getByRole('textbox', { name: 'Typed text on this page' }).fill('Second paper page');
  await expect(page.locator('.ink-status')).toHaveText('Saved on this device');
  await page.context().setOffline(false);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button',{name:'Download PDF',exact:true}).click();
  const pdf=await downloaded;
  const bytes=await readFile(await pdf.path());
  expect(bytes.subarray(0,8).toString()).toBe('%PDF-1.4');
  expect(bytes.toString('latin1')).toContain('/Count 4');
  expect(bytes.toString('latin1')).toContain('%%EOF');
  await page.getByRole('button', { name: 'Typing', exact: true }).click();
  await expect(page.locator('.rich-editor[data-save="classnote_draft"]')).toHaveText('Typed notes retained');
  await page.locator('#noteSaveButton').click();
  await expect(page.getByRole('heading', { name: 'Digital ink lecture' })).toBeVisible();
  await page.reload();
  await page.locator('#sidebar button[data-page="notebook"]').click();
  await page.locator('.note-card').filter({ hasText:'Digital ink lecture' }).getByRole('button',{name:'Open / edit'}).click();
  await page.getByRole('button', { name: 'Handwriting', exact: true }).click();
  await expect(page.locator('.ink-count')).toHaveText('Page 1 of 2');
  // Inspect saved vectors and mutable page objects; original typed content is stored separately.
  const stored = await page.evaluate(async () => {
    return await new Promise<Array<{ pages: Array<{strokes: unknown[]; objects: Array<{type:string;text:string;font:string}>}>; conversions?: Array<{corrected:string;originalStrokes:unknown[]}> }>>((resolve,reject) => {
      const open = indexedDB.open('digital-ink-v1');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const request = open.result.transaction('documents').objectStore('documents').getAll();
        request.onsuccess = () => { resolve(request.result); open.result.close(); };
        request.onerror = () => reject(request.error);
      };
    });
  });
  const lecture = stored.find(doc => doc.pages[0].objects?.some(o => o.text === 'Cardiac cycle: ventricular filling'));
  expect(lecture?.pages[0].strokes.length).toBeGreaterThan(0);
  expect(lecture?.conversions?.[0].corrected).toBe('Cardiac cycle');
  expect(lecture?.conversions?.[0].originalStrokes.length).toBeGreaterThan(0);
  expect(lecture?.pages[0].objects).toEqual(expect.arrayContaining([
    expect.objectContaining({type:'text',text:'Cardiac cycle'}),
    expect.objectContaining({type:'text',text:'Cardiac cycle: ventricular filling',font:'Georgia'}),
    expect.objectContaining({type:'box',text:'Left ventricle'})
  ]));
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Typed text on this page' })).toHaveValue('Second paper page');
  await page.getByRole('button', { name: 'Typing', exact: true }).click();
  await expect(page.locator('.rich-editor[data-save="classnote_draft"]')).toHaveText('Typed notes retained');
});

test('unconfigured recognition never sends an OCR request', async ({ page }) => {
  const anonymous = await page.request.get('/api/notebook/recognize');
  expect(anonymous.status()).toBe(401);
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  const status = await page.request.get('/api/notebook/recognize');
  expect(status.status()).toBe(200);
  expect(await status.json()).toEqual({ enabled:false });
});

test('cloud notebook snapshots are private and use compare-and-set revision control', async ({ page, browser }) => {
  const origin = 'http://localhost:3100';
  const api = '/api/notebook/sync';
  expect((await page.request.get(api)).status()).toBe(401);
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  const key = JSON.stringify(['lecture','test-cloud-lecture']);
  const upload = 'c68c5734-364a-4e68-8c18-93b8f170c110';
  const bytes = Buffer.from('fictional private notebook');
  const parameters = new URLSearchParams({key,upload,part:'0'});
  expect((await page.request.put(api+'?'+parameters,{headers:{Origin:origin,'Content-Type':'application/octet-stream'},data:bytes})).status()).toBe(200);
  const manifest = {key,upload,count:1,bytes:bytes.length,expectedRevision:0,title:'Fictional cloud note',kind:'lecture'};
  const commit = await page.request.post(api,{headers:{Origin:origin},data:manifest});
  expect(commit.status()).toBe(200);
  expect(await commit.json()).toEqual({revision:1});
  const conflict=await page.request.post(api,{headers:{Origin:origin},data:manifest});
  expect(conflict.status()).toBe(409);
  const p = new URLSearchParams({key,revision:'1',part:'0'});
  const payload = await page.request.get(api+'?'+p);
  expect(await payload.body()).toEqual(bytes);
  const other = await browser.newPage({baseURL:origin});
  try {
    await other.goto('/login');
    await other.getByLabel('Index number').fill('DEMO-PBL');
    await other.getByLabel('Password').fill('Fictional classroom only!');
    await other.getByRole('button',{name:'Sign in'}).click();
    await expect(other).toHaveURL(/\/planner$/);
    const list=await other.request.get(api);
    expect((await list.json()).documents).toEqual([]);
    expect((await other.request.get(api+'?'+p)).status()).toBe(409);
  } finally { await other.close(); }
});

test('PBL and secretary handwriting remains inside original sections', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-PBL');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/planner$/);
  await expect(page.locator('#sidebar')).toBeVisible();
  // The daily check-in opens asynchronously after the first login. Wait for
  // it to appear before interacting with controls underneath the modal.
  await expect(page.locator('#closeDaily')).toBeVisible();
  await page.locator('#closeDaily').click();
  await page.evaluate("db.cases.unshift({id:crypto.randomUUID(),title:'Fictional PBL',module:'Community Medicine',month:'December',status:'In progress',description:''})");
  await page.evaluate("caseId=db.cases[0].id;page='workspace';meeting='meeting1';stepIndex=0;render()");
  const original = page.locator('#view .rich-editor[data-save], #view textarea[data-save]').first();
  await expect(original).toBeVisible();
  await original.fill('Typed PBL entry');
  await page.getByRole('button',{name:'Handwriting',exact:true}).click();
  await expect(original).toBeHidden();
  await page.locator('.ink-editor').first().getByRole('button',{name:'Write in this section'}).click();
  await expect(page.locator('.ink-canvas')).toBeVisible();
  await page.locator('.ink-editor').first().getByRole('button',{name:'Text box',exact:true}).click();
  await page.getByRole('textbox',{name:'Object text',exact:true}).fill('PBL handwritten workspace text');
  await expect(page.locator('.ink-status')).toHaveText('Saved on this device');
  await page.getByRole('button',{name:'Typing',exact:true}).click();
  await expect(original).toBeVisible();
  await page.evaluate("page='secretary';newMinutes()");
  const minutes=page.locator('textarea[data-minute-field="brainstorm"]');
  await expect(minutes).toBeVisible();
  await minutes.fill('Typed meeting discussion');
  await page.getByRole('button',{name:'Handwriting',exact:true}).click();
  const editor=minutes.locator('xpath=following-sibling::*[1]');
  await editor.getByRole('button',{name:'Write in this section'}).click();
  await expect(editor.locator('.ink-canvas')).toBeVisible();
  const paper=editor.locator('.ink-scroll');
  await paper.scrollIntoViewIfNeeded();
  const bounds=await paper.boundingBox();
  if(!bounds) throw new Error('No minutes writing area');
  await page.mouse.move(bounds.x+30,bounds.y+30);
  await page.mouse.down();
  await page.mouse.move(bounds.x+100,bounds.y+70,{steps:8});
  await page.mouse.up();
  await expect(editor.locator('.ink-status')).toHaveText('Saved on this device');
  await editor.getByRole('button',{name:'Text box',exact:true}).click();
  await editor.getByRole('textbox',{name:'Object text',exact:true}).fill('Additional minutes text');
  await expect(editor.locator('.ink-status')).toHaveText('Saved on this device');
  await page.getByRole('button',{name:'Typing',exact:true}).click();
  await expect(minutes).toHaveValue('Typed meeting discussion');
});

test('recover synced minutes sections together without overwriting an existing record', async ({page})=>{
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page).toHaveURL(/\/planner$/);
  const origin='http://localhost:3100',api='/api/notebook/sync';
  const id=crypto.randomUUID();
  for(const [field,value] of [['brainstorm','Fictional brainstorming'],['closing','Fictional closing']]){
    const key=JSON.stringify(['minutes',id,field]),upload=crypto.randomUUID();
    const data=Buffer.concat([Buffer.from([0]),Buffer.from(JSON.stringify({version:1,doc:{key,pages:[{id:crypto.randomUUID(),paper:'lined',strokes:[],text:value,objects:[]}],updated:Date.now(),meta:{title:'Fictional grouped minutes',record:{[field]:value}}}}))]);
    const params=new URLSearchParams({key,upload,part:'0'});
    expect((await page.request.put(api+'?'+params,{headers:{Origin:origin,'Content-Type':'application/octet-stream'},data})).status()).toBe(200);
    expect((await page.request.post(api,{headers:{Origin:origin},data:{key,upload,count:1,bytes:data.length,expectedRevision:0,title:'Fictional grouped minutes',kind:'minutes'}})).status()).toBe(200);
  }
  await expect(page.locator('#sidebar')).toBeVisible();
  // The daily check-in opens asynchronously after the first login. Wait for
  // it to appear before interacting with controls underneath the modal.
  await expect(page.locator('#closeDaily')).toBeVisible();
  await page.locator('#closeDaily').click();
  await page.evaluate("page='secretary';render()");
  await page.getByRole('button',{name:'Cloud notebooks',exact:true}).click();
  const group=page.locator('.ink-cloud-row').filter({hasText:'Fictional grouped minutes'});
  await expect(group).toContainText('2 synced sections');
  page.once('dialog',d=>d.accept());
  await group.getByRole('button',{name:'Recover notebook'}).click();
  await expect(page.locator('textarea[data-minute-field="brainstorm"]')).toHaveValue('Fictional brainstorming');
  await expect(page.locator('textarea[data-minute-field="closing"]')).toHaveValue('Fictional closing');
  await page.getByRole('button',{name:'Cloud notebooks',exact:true}).click();
  await expect(group).toBeVisible();
  page.once('dialog',d=>d.accept());
  await group.getByRole('button',{name:'Recover notebook'}).click();
  await expect(page.getByRole('heading',{name:'Fictional grouped minutes (cloud copy)'})).toBeVisible();
  await page.getByRole('button',{name:'Handwriting',exact:true}).click();
  const area=page.locator('textarea[data-minute-field="closing"]').locator('xpath=following-sibling::*[1]');
  await area.getByRole('button',{name:'Write in this section'}).click();
  await expect(area.getByRole('textbox',{name:'Typed text on this page'})).toHaveValue('Fictional closing');
});

test('opted-in cloud sync uploads offline edits after reconnecting',async({page})=>{
  test.setTimeout(45000);
  await page.goto('/login');
  await page.getByLabel('Index number').fill('DEMO-OTHER');
  await page.getByLabel('Password').fill('Fictional classroom only!');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page).toHaveURL(/\/planner$/);
  await expect(page.locator('#sidebar')).toBeVisible();
  // The daily check-in opens asynchronously after the first login. Wait for
  // it to appear before interacting with controls underneath the modal.
  await expect(page.locator('#closeDaily')).toBeVisible();
  await page.locator('#closeDaily').click();
  await page.locator('#sidebar button[data-page="notebook"]').click();
  const title='Fictional offline sync '+crypto.randomUUID();
  await page.locator('#noteTitle').fill(title);
  await page.getByRole('button',{name:'Handwriting',exact:true}).click();
  await expect(page.locator('.ink-canvas')).toBeVisible();
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'Enable cloud sync',exact:true}).click();
  await expect(page.locator('.ink-cloud-status')).toHaveText('Cloud synced',{timeout:20000});
  await page.context().setOffline(true);
  await page.getByRole('textbox',{name:'Typed text on this page'}).fill('Fictional offline entry');
  await expect(page.locator('.ink-status')).toHaveText('Saved on this device');
  await expect(page.locator('.ink-cloud-status')).toHaveText('Saved offline · waiting for connection');
  // Let the first queued retry observe the offline state, then simulate a
  // missed reconnect event (e.g. a suspended/backgrounded browser tab).
  await page.waitForTimeout(1700);
  await page.evaluate(()=>window.addEventListener('online',event=>event.stopImmediatePropagation(),{capture:true,once:true}));
  await page.context().setOffline(false);
  await expect(page.locator('.ink-cloud-status')).toHaveText('Cloud synced',{timeout:20000});
  await expect.poll(async()=>{
    const r=await page.request.get('/api/notebook/sync');
    const data=await r.json();
    return data.documents.find((d:{title:string})=>d.title===title)?.revision||0;
  },{timeout:20000}).toBeGreaterThanOrEqual(2);
  const listing=await page.request.get('/api/notebook/sync');
  const {documents}=await listing.json();
  const synced=documents.find((d:{title:string})=>d.title===title);
  const params=new URLSearchParams({key:synced.document_key,revision:String(synced.revision),part:'0'});
  const response=await page.request.get('/api/notebook/sync?'+params);
  expect(response.ok()).toBeTruthy();
  const bytes=await response.body();
  const payload=JSON.parse((bytes[0]===1?gunzipSync(bytes.subarray(1)):bytes.subarray(1)).toString('utf8'));
  expect(payload.doc.pages[0].text).toBe('Fictional offline entry');
});
