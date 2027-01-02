/* Digital ink, isolated from the archived planner's typed data. */
(() => {
  'use strict';
  const W = 900, H = 1200;
  const saveLegacy = () => localStorage.setItem(KEY, JSON.stringify(db));
  const clone = value => structuredClone(value);
  const uidInk = () => crypto.randomUUID();
  const makePage = (paper = 'lined') => ({ id: uidInk(), paper, strokes: [], text: '', objects: [] });
  const newDoc = key => ({ key, pages: [makePage()], updated: Date.now() });
  const docs = new Map(), pending = new Map();
  const dbReady = new Promise((resolve, reject) => {
    const request = indexedDB.open('digital-ink-v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('documents', { keyPath: 'key' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  // Make an unavailable database an explicit error instead of an unhandled rejection.
  dbReady.catch(() => {});
  function tx(mode, run) {
    return dbReady.then(database => new Promise((resolve, reject) => {
      const transaction = database.transaction('documents', mode);
      const request = run(transaction.objectStore('documents'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('Storage transaction aborted'));
    }));
  }
  async function read(key) {
    if (docs.has(key)) return docs.get(key);
    if (!pending.has(key)) pending.set(key, tx('readonly', store => store.get(key)).then(value => {
      const doc = value || newDoc(key);
      docs.set(key, doc); return doc;
    }).finally(() => pending.delete(key)));
    return pending.get(key);
  }
  let writes = Promise.resolve();
  function save(doc, status) {
    doc.updated = Math.max(Date.now(), (doc.updated || 0) + 1);
    if(doc.sync?.enabled){
      doc.sync.dirty=true;
      if(!doc.sync.conflict)cloudMessage(doc.key,navigator.onLine?'New changes queued':'Changes queued · offline');
    }
    const snapshot = clone(doc);
    // Queue in completion order, even if a prior write fails.
    status.textContent = 'Saving on device…';
    writes = writes.catch(() => {}).then(() => tx('readwrite', store => store.put(snapshot)));
    writes.then(() => { status.textContent = 'Saved on this device'; scheduleCloud(doc); }, () => {
      status.textContent = 'Could not save — keep this tab open and retry';
    });
    return writes;
  }
  // Sync is opt-in per document. No legacy data is sent just by visiting a notebook.
  const CHUNK_SIZE=524288, MAX_SYNC=40*1024*1024, cloudTimers=new Map(), cloudRunning=new Set(), cloudRequested=new Set(), cloudStatus=new Map();
  const api='/api/notebook/sync';
  function cloudMessage(key,message){cloudStatus.get(key)?.forEach(node=>{if(node.isConnected)node.textContent=message;});}
  function enqueueLocal(doc){
    const snapshot=clone(doc);
    writes=writes.catch(()=>{}).then(()=>tx('readwrite',store=>store.put(snapshot)));
    return writes;
  }
  function scheduleCloud(doc, delay=1500){
    if(!doc.sync?.enabled||doc.sync.conflict||!doc.sync.dirty)return;
    clearTimeout(cloudTimers.get(doc.key));cloudTimers.delete(doc.key);
    if(!navigator.onLine)cloudMessage(doc.key,'Saved offline · waiting for connection');
    if(cloudRunning.has(doc.key)){cloudRequested.add(doc.key);return;}
    cloudTimers.set(doc.key,setTimeout(()=>{cloudTimers.delete(doc.key);void syncToCloud(doc);},delay));
  }
  function encodeBlob(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);
    });
  }
  async function pack(doc){
    const copy=clone(doc);delete copy.sync;
    if(copy.attachments)for(const a of copy.attachments){
      a.data=await encodeBlob(a.blob);delete a.blob;
    }
    const raw=new Blob([JSON.stringify({version:1,doc:copy})],{type:'application/json'});
    if(raw.size>100*1024*1024)throw new Error('Notebook snapshot is too large to synchronise; local copy is safe.');
    if(typeof CompressionStream==='function'){
      const compressed=await new Response(raw.stream().pipeThrough(new CompressionStream('gzip'))).blob();
      return new Blob([new Uint8Array([1]),compressed]);
    }
    return new Blob([new Uint8Array([0]),raw]);
  }
  async function syncToCloud(doc){
    if(!doc.sync?.enabled||!doc.sync.dirty||doc.sync.conflict)return;
    if(cloudRunning.has(doc.key)){cloudRequested.add(doc.key);return;}
    if(!navigator.onLine){
      cloudMessage(doc.key,'Saved offline · waiting for connection');
      // A browser can miss its online event while backgrounded. Retry locally
      // until connectivity returns, without issuing requests while offline.
      scheduleCloud(doc,5000);return;
    }
    cloudRunning.add(doc.key);
    const savedAt=doc.updated, expected=doc.sync.revision||0;
    try{
      cloudMessage(doc.key,'Syncing private notebook…');
      const snapshot=await pack(doc);
      if(snapshot.size>MAX_SYNC)throw new Error('Cloud snapshot exceeds 40 MB. Local copy is still saved.');
      const upload=uidInk(),count=Math.ceil(snapshot.size/CHUNK_SIZE);
      for(let i=0;i<count;i++){
        if(!doc.sync.enabled)return;
        const params=new URLSearchParams({key:doc.key,upload,part:String(i)});
        const result=await fetch(api+'?'+params,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:snapshot.slice(i*CHUNK_SIZE,(i+1)*CHUNK_SIZE)});
        if(!result.ok){const info=await result.json().catch(()=>({}));throw new Error(info.error||'Could not upload notebook.');}
      }
      if(!doc.sync.enabled)return;
      const result=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:doc.key,upload,count,bytes:snapshot.size,expectedRevision:expected,title:String(doc.meta?.title||'Untitled notebook').slice(0,240),kind:JSON.parse(doc.key)[0]})});
      const info=await result.json().catch(()=>({}));
      if(result.status===409&&typeof info.revision==='number'){
        doc.sync.conflict=true;await enqueueLocal(doc);cloudMessage(doc.key,'Cloud conflict · local copy retained; use Cloud notebooks to recover separately');return;
      }
      if(!result.ok)throw new Error(info.error||'Could not finish synchronisation.');
      doc.sync.revision=info.revision;
      doc.sync.dirty=doc.updated!==savedAt;
      await enqueueLocal(doc);
      cloudMessage(doc.key,doc.sync.dirty?'New changes queued':'Cloud synced');
      if(doc.sync.dirty)scheduleCloud(doc);
    }catch(error){
      cloudMessage(doc.key,navigator.onLine?(error.message||'Sync failed; local copy safe'):'Saved offline · waiting for connection');
    }finally{
      cloudRunning.delete(doc.key);
      const requested=cloudRequested.delete(doc.key);
      if(doc.sync?.enabled&&doc.sync.dirty&&!doc.sync.conflict&&(requested||doc.updated!==savedAt||!navigator.onLine))scheduleCloud(doc,navigator.onLine?1500:5000);
    }
  }
  function resumeCloudQueue(){
    // Wait for queued local writes; never recover a stale saved copy over an
    // open editor or retry notes that were not explicitly opted in.
    void writes.catch(()=>{}).then(()=>tx('readonly',store=>store.getAll())).then(entries=>{
      for(const entry of entries){
        if(!entry.sync?.enabled||!entry.sync.dirty||entry.sync.conflict)continue;
        if(pending.has(entry.key)){void pending.get(entry.key).then(doc=>scheduleCloud(doc,0)).catch(()=>{});continue;}
        if(!docs.has(entry.key))docs.set(entry.key,entry);
        scheduleCloud(docs.get(entry.key),0);
      }
    }).catch(()=>{});
  }
  window.addEventListener('online',resumeCloudQueue);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&navigator.onLine)resumeCloudQueue();});
  resumeCloudQueue();
  function captureMeta(el,key){
    const [kind,id,,field]=JSON.parse(key);
    if(kind==='lecture'){
      return {title:document.querySelector('#noteTitle')?.value.trim()||'Untitled lecture',subject:document.querySelector('#noteSubject')?.value||'',date:db.notebook.find(note=>note.id===id)?.date||isoToday(),typed:richSafe(el.innerHTML)};
    }
    if(kind==='minutes'){
      const record=clone(db.minutes.find(m=>m.id===id)||{id,title:'Meeting minutes'});
      record[JSON.parse(key)[2]]=el.value;
      return {title:record.title||'Meeting minutes',record};
    }
    const record=clone(db.cases.find(c=>c.id===id)||{id,title:'Case journal'});
    return {title:record.title||'Case journal',record,field,typed:el.dataset.rich==='true'?richSafe(el.innerHTML):el.value};
  }
  async function downloadSnapshot(item){
    const count=Math.ceil(item.bytes/CHUNK_SIZE);
    if(count>80||count<1)throw new Error('Invalid snapshot size.');
    const parts=[];
    for(let i=0;i<count;i++){
      const params=new URLSearchParams({key:item.document_key,revision:String(item.revision),part:String(i)});
      const result=await fetch(api+'?'+params,{cache:'no-store'});
      if(!result.ok)throw new Error('Cloud version changed. Reopen the list.');
      parts.push(await result.blob());
    }
    const blob=new Blob(parts);if(blob.size!==item.bytes)throw new Error('Incomplete download.');
    const prefix=new Uint8Array(await blob.slice(0,1).arrayBuffer())[0];
    if(prefix!==0&&prefix!==1)throw new Error('Unknown snapshot format.');
    let stream=blob.slice(1).stream();
    if(prefix===1){if(typeof DecompressionStream!=='function')throw new Error('This browser cannot open compressed snapshots.');stream=stream.pipeThrough(new DecompressionStream('gzip'));}
    const reader=stream.getReader(),buffers=[];let size=0;
    while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>100*1024*1024){await reader.cancel();throw new Error('Snapshot exceeds local safety limit.');}buffers.push(x.value);}
    const value=JSON.parse(await new Blob(buffers).text()),doc=value?.doc;
    if(value?.version!==1||doc?.key!==item.document_key||!Array.isArray(doc.pages)||!doc.pages.length||doc.pages.length>1000)throw new Error('Invalid notebook snapshot.');
    for(const p of doc.pages){
      if(typeof p.id!=='string'||!['lined','blank','grid'].includes(p.paper)||!Array.isArray(p.strokes)||typeof p.text!=='string')throw new Error('Invalid page.');
      if(p.background&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.background))throw new Error('Invalid image.');
      if(p.objects!==undefined&&(!Array.isArray(p.objects)||p.objects.length>500||p.objects.some(o=>!validObject(o))))throw new Error('Invalid page objects.');
      for(const s of p.strokes){
        if(!['pen','pencil','highlight'].includes(s.tool)||!/^#[0-9a-f]{6}$/i.test(s.color)||!Number.isFinite(s.width)||s.width<1||s.width>18||!Array.isArray(s.points)||s.points.length>30000||s.points.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.pressure)))throw new Error('Invalid stroke.');
      }
    }
    for(const a of doc.attachments||[]){
      if(typeof a.data!=='string'||!['application/pdf','image/png','image/jpeg','image/webp'].includes(a.mime))throw new Error('Invalid attachment.');
      const binary=atob(a.data);a.blob=new Blob([Uint8Array.from(binary,c=>c.charCodeAt(0))],{type:a.mime});delete a.data;
    }
    return doc;
  }
  function recordParts(key){
    const p=JSON.parse(key),[kind,id]=p;
    if(!Array.isArray(p)||!['lecture','minutes','case'].includes(kind)||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||p.length!==({lecture:2,minutes:3,case:4})[kind]||p.slice(2).some(x=>typeof x!=='string'||!/^[a-z0-9_]{1,100}$/i.test(x)))throw new Error('Invalid notebook record identifier.');
    return p;
  }
  function putGroup(entries){
    writes=writes.catch(()=>{}).then(()=>dbReady).then(database=>new Promise((resolve,reject)=>{
      const tr=database.transaction('documents','readwrite'),store=tr.objectStore('documents');
      for(const incoming of entries)store.add(clone(incoming));
      tr.oncomplete=()=>resolve();tr.onerror=()=>reject(tr.error);tr.onabort=()=>reject(tr.error||new Error('Notebook recovery was not saved.'));
    }));
    return writes;
  }
  async function recoverGroup(items){
    const parts=recordParts(items[0].document_key),[kind,id]=parts;
    const local=await tx('readonly',store=>store.getAll());
    const hasInk=local.some(d=>{try{const p=recordParts(d.key);return p[0]===kind&&p[1]===id;}catch{return false;}});
    const existing=kind==='lecture'?db.notebook.some(x=>x.id===id):kind==='minutes'?db.minutes.some(x=>x.id===id):db.cases.some(x=>x.id===id);
    const collision=hasInk||existing;
    if(!confirm((collision?'Local work exists. Recover all available synced sections as a separate record, without overwriting anything?':'Recover all available synced sections into your local notebook?')+' Only fields previously synced are included.'))return;
    const newId=collision?uidInk():id,incoming=[];
    for(const item of items){
      const p=recordParts(item.document_key);if(p[0]!==kind||p[1]!==id)throw new Error('Mismatched notebook group.');
      const doc=await downloadSnapshot(item);p[1]=newId;doc.key=JSON.stringify(p);
      doc.sync=collision?{enabled:false,revision:0,dirty:false}:{enabled:true,revision:item.revision,dirty:false};
      incoming.push(doc);
    }
    // All synced fields are downloaded and validated before writing any of them.
    // Use one IndexedDB transaction so partial downloads do not produce partial ink records.
    const meta=incoming[0].meta||{},title=String(meta.title||items[0].title)+(collision?' (cloud copy)':'');
    const safeTitle=title.slice(0,400);
    let record;
    if(kind==='lecture')record={id:newId,title:safeTitle,subject:String(meta.subject||''),body:richSafe(String(meta.typed||'')),date:String(meta.date||isoToday())};
    else if(kind==='minutes'){
      const fields=['course','group','meetingType','date','startTime','endTime','venue','chairperson','secretary','attendance','absent','agenda','opening','unfamiliarWords','definitions','problemDefinition','brainstorm','known','unknown','inventoryNotes','learningObjectives','evaluation','otherBusiness','actionPoints','nextDay','nextDate','nextTime','nextVenue','closing'];
      record={id:newId,title:safeTitle};for(const field of fields)record[field]=String(meta.record?.[field]||'');
      for(const doc of incoming){const field=recordParts(doc.key)[2];if(fields.includes(field))record[field]=String(doc.meta?.record?.[field]||'');}
      record.updatedAt=new Date().toISOString();
    }else record={id:newId,title:safeTitle,module:String(meta.record?.module||''),month:String(meta.record?.month||''),status:String(meta.record?.status||'In progress'),description:String(meta.record?.description||'')};
    await putGroup(incoming);
    for(const doc of incoming)docs.set(doc.key,doc);
    if(kind==='lecture'){if(record.subject&&!db.subjects.includes(record.subject))db.subjects.push(record.subject);db.notebook.unshift(record);}
    else if(kind==='minutes')db.minutes.unshift(record);
    else {db.cases.unshift(record);for(const doc of incoming){const p=recordParts(doc.key);db.journal[newId+'|'+p[3]]=richSafe(String(doc.meta?.typed||''));}}
    saveLegacy();
    if(kind==='lecture'){page='notebook';selectedSubject=null;}
    else if(kind==='minutes'){page='secretary';activeMinuteId=newId;}
    else {page='workspace';caseId=newId;meeting=String(parts[2]||'meeting1');stepIndex=0;}
    render();
  }
  async function cloudLibrary(bar){
    const panel=element('div','','ink-cloud-library');bar.after(panel);panel.append(element('p','Loading private cloud notebooks…'));
    try{
      const res=await fetch(api,{cache:'no-store'}),info=await res.json();panel.replaceChildren();
      if(!res.ok||!info.enabled){panel.append(element('p',info.error||'Cloud synchronisation is not enabled by the administrator.'));return;}
      panel.append(element('strong','Your private cloud snapshots'));
      if(!info.documents.length)panel.append(element('p','No snapshots have been synchronised.'));
      const groups=new Map();
      for(const item of info.documents){
        try{const [kind,id]=recordParts(item.document_key),group=JSON.stringify([kind,id]);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(item);}catch{panel.append(element('p','An incompatible snapshot was skipped; the cloud copy remains unchanged.'));}
      }
      for(const items of groups.values()){
        const item=items[0],line=element('div','','ink-cloud-row');line.append(element('span',item.title+' · '+item.kind+' · '+items.length+' synced section'+(items.length===1?'':'s')));
        const recover=btn('Recover notebook',async()=>{recover.disabled=true;try{await recoverGroup(items);}catch(err){line.append(element('p',err.message||'Unable to recover.'));}finally{recover.disabled=false;}},line);panel.append(line);
      }
    }catch{panel.replaceChildren(element('p','Could not open cloud notebooks. Your local notes are safe.'));}
    finally{btn('Close cloud notebooks',()=>panel.remove(),panel);}
  }
  let mode = 'typing';
  const supported = () => ['workspace', 'secretary', 'notebook'].includes(page);
  let draftId;
  try { draftId = localStorage.getItem('ink-lecture-draft'); } catch {}
  function getDraft() {
    if (!draftId) {
      draftId = uidInk();
      try { localStorage.setItem('ink-lecture-draft', draftId); } catch {}
    }
    return draftId;
  }
  function retireDraft() {
    draftId = null;
    try { localStorage.removeItem('ink-lecture-draft'); } catch {}
  }
  function docKey(el) {
    if (page === 'notebook') return JSON.stringify(['lecture', document.querySelector('#noteId')?.value || getDraft()]);
    if (page === 'secretary') return JSON.stringify(['minutes', el.dataset.minuteId, el.dataset.minuteField]);
    return JSON.stringify(['case', caseId, meeting, el.dataset.save]);
  }
  function drawStroke(ctx, stroke, offsetX = 0, offsetY = 0) {
    const points = stroke.points;
    if (!points.length) return;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = stroke.color;
    ctx.globalAlpha = stroke.tool === 'highlight' ? 0.28 : stroke.tool === 'pencil' ? 0.78 : 1;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const base = stroke.width * (stroke.tool === 'highlight' ? 2.8 : 1);
    const thickness = point => base * (stroke.tool === 'highlight' ? 1 : 0.35 + 0.9 * point.pressure);
    // Build one filled outline so highlighter segments don't create darker seams.
    const left = [], right = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i], before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
      const dx = after.x - before.x, dy = after.y - before.y, len = Math.hypot(dx, dy) || 1;
      const r = thickness(p) / 2;
      left.push([p.x - dy / len * r + offsetX, p.y + dx / len * r + offsetY]);
      right.push([p.x + dy / len * r + offsetX, p.y - dx / len * r + offsetY]);
    }
    ctx.beginPath();
    if (points.length === 1) {
      ctx.arc(points[0].x + offsetX, points[0].y + offsetY, thickness(points[0]) / 2, 0, Math.PI * 2);
    } else {
      ctx.moveTo(...left[0]); left.slice(1).forEach(p => ctx.lineTo(...p));
      right.reverse().forEach(p => ctx.lineTo(...p)); ctx.closePath();
    }
    ctx.fill();
    if (points.length > 1 && stroke.tool !== 'highlight') {
      for (const p of [points[0], points[points.length - 1]]) {
        ctx.beginPath(); ctx.arc(p.x + offsetX, p.y + offsetY, thickness(p) / 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  const backgrounds=new Map();
  function backgroundImage(source) {
    if(!source)return Promise.resolve(null);
    if(!backgrounds.has(source))backgrounds.set(source,new Promise((resolve,reject)=>{
      const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=source;
    }));
    const value=backgrounds.get(source);
    if(backgrounds.size>4)backgrounds.delete(backgrounds.keys().next().value);
    return value;
  }
  let pdfLoader;
  function pdfLibrary(){
    if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
    if(!pdfLoader)pdfLoader=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';resolve(window.pdfjsLib);};
      script.onerror=()=>{pdfLoader=null;reject(new Error('Could not load PDF rendering'));};document.head.append(script);
    });
    return pdfLoader;
  }
  const objectFonts=['Arial','Georgia','Verdana','Times New Roman','Courier New'];
  const objectTypes=['text','box','oval','arrow','table','image'];
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function newObject(type){
    return {id:uidInk(),type,x:100,y:100,w:380,h:type==='arrow'?80:190,
      text:type==='text'?'Type your notes here':type==='table'?'Heading 1 | Heading 2\n | ':type==='image'?'':'Label',
      color:'#203047',fill:'#ffffff',font:'Arial',size:24,align:'left',bold:false,italic:false,underline:false,highlight:false};
  }
  function validObject(o){
    return o&&typeof o.id==='string'&&objectTypes.includes(o.type)&&['x','y','w','h','size'].every(k=>Number.isFinite(o[k]))&&
      o.w>=20&&o.h>=20&&o.w<=W&&o.h<=H&&o.x>=0&&o.y>=0&&o.x+o.w<=W+.01&&o.y+o.h<=H+.01&&o.size>=12&&o.size<=60&&
      typeof o.text==='string'&&o.text.length<=12000&&objectFonts.includes(o.font)&&['left','center','right'].includes(o.align)&&
      /^#[0-9a-f]{6}$/i.test(o.color)&&/^#[0-9a-f]{6}$/i.test(o.fill)&&
      (o.type!=='image'||(typeof o.src==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(o.src)));
  }
  function drawObject(ctx,o,img){
    ctx.save();ctx.translate(o.x,o.y);ctx.beginPath();ctx.rect(0,0,o.w,o.h);ctx.clip();
    ctx.strokeStyle=o.color;ctx.fillStyle=o.fill;ctx.lineWidth=3;
    if(o.type==='image'){
      if(img){const ratio=Math.min(o.w/img.width,o.h/img.height);ctx.drawImage(img,(o.w-img.width*ratio)/2,(o.h-img.height*ratio)/2,img.width*ratio,img.height*ratio);}
      ctx.restore();return;
    }
    if(o.type==='arrow'){
      const y=o.h/2;ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(o.w-10,y);ctx.lineTo(o.w-30,y-14);ctx.moveTo(o.w-10,y);ctx.lineTo(o.w-30,y+14);ctx.stroke();ctx.restore();return;
    }
    if(o.type==='oval'){ctx.beginPath();ctx.ellipse(o.w/2,o.h/2,o.w/2-3,o.h/2-3,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
    if(o.type==='box'){ctx.fillRect(2,2,o.w-4,o.h-4);ctx.strokeRect(2,2,o.w-4,o.h-4);}
    ctx.fillStyle=o.color;ctx.textBaseline='top';ctx.font=(o.italic?'italic ':'')+(o.bold?'bold ':'')+o.size+'px '+o.font;
    function line(value,x,y,w){
      const tw=ctx.measureText(value).width,px=o.align==='center'?x+(w-tw)/2:o.align==='right'?x+w-tw:x;
      if(o.highlight){ctx.fillStyle='#ffeb83';ctx.fillRect(px,y,tw,o.size*1.2);ctx.fillStyle=o.color;}
      ctx.fillText(value,px,y);
      if(o.underline){ctx.fillRect(px,y+o.size+2,tw,1.5);}
    }
    function block(value,x,y,w,h){
      ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();let yy=y;
      for(const paragraph of value.split('\n')){
        let current='';
        for(const word of paragraph.split(/\s+/)){
          const next=current?current+' '+word:word;
          if(current&&ctx.measureText(next).width>w){line(current,x,yy,w);yy+=o.size*1.35;current=word;}else current=next;
        }
        line(current,x,yy,w);yy+=o.size*1.35;if(yy>y+h)break;
      }ctx.restore();
    }
    if(o.type==='table'){
      const rows=o.text.split('\n').slice(0,20).map(row=>row.split('|').slice(0,12));
      const cols=Math.max(1,...rows.map(r=>r.length)),rh=o.h/rows.length,cw=o.w/cols;
      rows.forEach((row,i)=>{for(let j=0;j<cols;j++){ctx.fillStyle=i===0?'#e5edf8':o.fill;ctx.fillRect(j*cw,i*rh,cw,rh);ctx.strokeRect(j*cw,i*rh,cw,rh);ctx.fillStyle=o.color;block((row[j]||'').trim(),j*cw+7,i*rh+7,Math.max(1,cw-14),Math.max(1,rh-14));}});
    }else block(o.text,12,12,o.w-24,o.h-24);
    ctx.restore();
  }
  async function renderPage(ctx,p){
    drawPaper(ctx,p.paper);if(p.background)ctx.drawImage(await backgroundImage(p.background),0,0,W,H);
    for(const o of p.objects||[])drawObject(ctx,o,o.type==='image'?await backgroundImage(o.src):null);
    p.strokes.forEach(s=>drawStroke(ctx,s));
  }
  // Small dependency-free, raster PDF writer. Page images are loss-compressed; source vectors stay editable.
  async function encodePdfCanvas(canvas){
    const width=canvas.width,height=canvas.height;
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Unable to render PDF page.')),'image/jpeg',.92));
    const image=new Uint8Array(await blob.arrayBuffer());canvas.width=1;canvas.height=1;return {image,width,height};
  }
  async function downloadPdf(pages,title){
    const encoder=new TextEncoder(),chunks=[],offsets=[0];let length=0;
    function append(value){const bytes=typeof value==='string'?encoder.encode(value):value;chunks.push(bytes);length+=bytes.byteLength;}
    function object(id,body){offsets[id]=length;append(id+' 0 obj\n');append(body);append('\nendobj\n');}
    function stream(id,dictionary,bytes){offsets[id]=length;append(id+' 0 obj\n<< '+dictionary+' /Length '+bytes.byteLength+' >>\nstream\n');append(bytes);append('\nendstream\nendobj\n');}
    append('%PDF-1.4\n');append(new Uint8Array([37,226,227,207,211,10]));
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
    for(let i=0;i<pages.length;i++){
      const base=3+i*3,{image,width:iw,height:ih}=pages[i];
      const width=Math.min(555,802*iw/ih),height=width*ih/iw;
      object(base,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /PageImage '+(base+1)+' 0 R >> >> /Contents '+(base+2)+' 0 R >>');
      stream(base+1,'/Type /XObject /Subtype /Image /Width '+iw+' /Height '+ih+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',image);
      stream(base+2,'',encoder.encode('q '+width.toFixed(2)+' 0 0 '+height.toFixed(2)+' '+((595-width)/2).toFixed(2)+' '+((842-height)/2).toFixed(2)+' cm /PageImage Do Q'));
    }
    const xref=length;append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)append(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    const blob=new Blob(chunks,{type:'application/pdf'}),url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download=(title.replace(/[^a-z0-9 _-]/gi,'').trim().slice(0,100)||'Notebook')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function textPdfPages(title,value){
    const pages=[];let canvas,ctx,y;
    function fresh(){if(pages.length>=30)throw new Error('Too many typed export pages. Use Print / Save PDF instead.');canvas=element('canvas');canvas.width=W*1.5;canvas.height=H*1.5;ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#203047';ctx.font='bold 30px Arial';ctx.fillText(title.slice(0,80),48,64);ctx.font='22px Arial';ctx.textBaseline='top';y=96;pages.push({canvas});}
    function put(line){if(y>H-55)fresh();ctx.fillText(line,48,y);y+=33;}
    fresh();for(const paragraph of String(value).split('\n')){
      let line='';for(const word of paragraph.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>W-96){put(line);line='';}if(ctx.measureText(word).width>W-96){for(const char of word){if(ctx.measureText(line+char).width>W-96){put(line);line='';}line+=char;}}else line=line?line+' '+word:word;}put(line);
    }return pages;
  }
  async function inkPdfPages(doc,title,typed){
    const pages=[];async function addText(label,value){for(const item of textPdfPages(label,value))pages.push(await encodePdfCanvas(item.canvas));}if(typed.trim())await addText(title,typed);
    if(doc.pages.length>20)throw new Error('Download up to 20 paper pages at a time; use Print / Save PDF for a larger notebook.');
    for(const p of doc.pages){const canvas=element('canvas');canvas.width=W*1.5;canvas.height=H*1.5;const ctx=canvas.getContext('2d');ctx.scale(1.5,1.5);await renderPage(ctx,p);pages.push(await encodePdfCanvas(canvas));if(p.text.trim())await addText('Additional typed notes',p.text);if(pages.length>30)throw new Error('Document is too large for direct export. Use Print / Save PDF instead.');}
    if(pages.length>30)throw new Error('Document is too large for direct export. Use Print / Save PDF instead.');
    return pages;
  }
  function drawPaper(ctx, paper) {
    ctx.fillStyle = '#fffefa'; ctx.fillRect(0,0,W,H);
    if (paper === 'blank') return;
    ctx.strokeStyle = '#dbe4f0'; ctx.lineWidth = 1;
    for (let y = 48; y < H; y += 42) {
      ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke();
    }
    if (paper === 'grid') for (let x = 0; x < W; x += 42) {
      ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke();
    } else {
      ctx.strokeStyle = '#eebcc3'; ctx.beginPath(); ctx.moveTo(65,0); ctx.lineTo(65,H); ctx.stroke();
    }
  }
  function element(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function btn(label, fn, parent) {
    const b = element('button', label, 'ink-button'); b.type = 'button';
    b.addEventListener('click', fn); parent.append(b); return b;
  }
  const mounted = [];
  function clear() {
    for (const m of mounted.splice(0)) {
      m.destroy(); m.el.hidden = false;
      if (m.toolbar) m.toolbar.hidden = false;
    }
    document.querySelector('.ink-modebar')?.remove();document.querySelector('.ink-cloud-library')?.remove();
  }
  function candidates() {
    if (page === 'secretary') return [...document.querySelectorAll('#view textarea[data-minute-field]')];
    if (page === 'notebook') return [...document.querySelectorAll('#noteForm .rich-editor[data-save]')];
    return [...document.querySelectorAll('#view .rich-editor[data-save], #view textarea[data-save]')];
  }
  async function printMeeting(fields){
    const popup=window.open('','_blank');
    if(!popup)return;
    const out=popup.document;out.title='My Medical School — PBL minutes with handwriting';
    const style=out.createElement('style');style.textContent='@page{size:A4;margin:13mm}body{font:14px Arial;color:#1c2b45}h1{font-size:22px}h2{font-size:15px;color:#315878;break-after:avoid}p{white-space:pre-wrap}article{break-inside:avoid;margin-bottom:14px}img{width:100%;max-height:215mm;object-fit:contain}';out.head.append(style);
    const title=out.createElement('h1');title.textContent='PBL meeting minutes';out.body.append(title);
    for(const field of fields){
      const wrapper=field.closest('label');
      const label=wrapper?.querySelector('span')?.textContent||field.dataset.minuteField;
      const typed=String(field.value||'');let ink=null;
      if(field.tagName==='TEXTAREA')ink=await read(JSON.stringify(['minutes',field.dataset.minuteId,field.dataset.minuteField]));
      const pages=ink?.pages.filter(p=>p.strokes.length||p.text||p.objects?.length||p.background)||[];
      if(!typed.trim()&&!pages.length)continue;
      const heading=out.createElement('h2');heading.textContent=label;out.body.append(heading);
      if(typed){const para=out.createElement('p');para.textContent=typed;out.body.append(para);}
      for(const page of pages){
        const c=document.createElement('canvas');c.width=W*2;c.height=H*2;
        const ctx=c.getContext('2d');ctx.scale(2,2);await renderPage(ctx,page);
        const article=out.createElement('article'),img=out.createElement('img');img.src=c.toDataURL('image/png');article.append(img);
        if(page.text){const para=out.createElement('p');para.textContent=page.text;article.append(para);}out.body.append(article);
      }
    }
    await Promise.all([...out.images].map(image=>image.decode().catch(()=>{})));popup.focus();popup.print();
  }
  function addFormatting(el) {
    const toolbar=el.closest('.rich-field')?.querySelector('.rich-toolbar');
    if(!toolbar||toolbar.querySelector('.ink-format'))return;
    const controls=element('span','','ink-format');
    let range;
    const capture=()=>{const s=window.getSelection();if(s?.rangeCount&&el.contains(s.anchorNode)&&el.contains(s.focusNode))range=s.getRangeAt(0).cloneRange();};
    el.addEventListener('keyup',capture);el.addEventListener('pointerup',capture);el.addEventListener('blur',capture);
    function apply(command,value){
      if(!range||!el.contains(range.commonAncestorContainer))return;
      el.focus();const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      document.execCommand('styleWithCSS',false,true);document.execCommand(command,false,value);
      el.dispatchEvent(new Event('input',{bubbles:true}));capture();
    }
    const font=element('select');font.setAttribute('aria-label','Note font');['Font','Arial','Georgia','Verdana','Times New Roman'].forEach((label,i)=>{const o=element('option',label);o.value=i?label:'';font.append(o);});
    font.onchange=()=>{if(font.value)apply('fontName',font.value);font.value='';};controls.append(font);
    const size=element('select');size.setAttribute('aria-label','Note font size');['Size','Small','Normal','Large','Extra large'].forEach((label,i)=>{const o=element('option',label);o.value=i?String([0,2,3,4,5][i]):'';size.append(o);});
    size.onchange=()=>{if(size.value)apply('fontSize',size.value);size.value='';};controls.append(size);
    const heading=element('select');heading.setAttribute('aria-label','Heading style');[['Style',''],['Paragraph','p'],['Heading','h2'],['Subheading','h3']].forEach(([label,value])=>{const o=element('option',label);o.value=value;heading.append(o);});
    heading.onchange=()=>{if(heading.value)apply('formatBlock',heading.value);heading.value='';};controls.append(heading);
    for(const [label,cmd] of [['Numbered list','insertOrderedList'],['Align left','justifyLeft'],['Centre','justifyCenter'],['Align right','justifyRight']])btn(label,()=>apply(cmd,''),controls);
    toolbar.append(controls);
  }
  function mount() {
    clear();
    if (!supported()&&page!=='cases') return;
    const fields = supported()?candidates():[];
    const bar = element('div', '', 'ink-modebar');
    if(!fields.length){btn('Cloud notebooks',()=>{if(!document.querySelector('.ink-cloud-library'))void cloudLibrary(bar);},bar);document.querySelector('#view').prepend(bar);return;}
    bar.append(element('span', 'Writing mode', 'ink-mode-label'));
    const typing = btn('Typing', () => { mode = 'typing'; mount(); }, bar);
    const handwriting = btn('Handwriting', () => { mode = 'handwriting'; mount(); }, bar);
    typing.setAttribute('aria-pressed', String(mode === 'typing'));
    handwriting.setAttribute('aria-pressed', String(mode === 'handwriting'));
    btn('Cloud notebooks',()=>{if(!document.querySelector('.ink-cloud-library'))void cloudLibrary(bar);},bar);
    if(page==='secretary'&&document.querySelector('#view [data-minute-field]')){
      btn('Print meeting with ink',()=>{void printMeeting([...document.querySelectorAll('#view [data-minute-field]')]);},bar);
      const exportMeeting=btn('Download meeting PDF',async()=>{
        exportMeeting.disabled=true;exportMeeting.textContent='Preparing meeting PDF…';
        try{
          const pages=[];let textBuffer=[];
          async function flush(){
            if(!textBuffer.length)return;
            for(const item of textPdfPages('PBL meeting minutes',textBuffer.join('\n\n')))pages.push(await encodePdfCanvas(item.canvas));
            textBuffer=[];
          }
          for(const field of document.querySelectorAll('#view [data-minute-field]')){
            const label=field.closest('label')?.querySelector('span')?.textContent||field.dataset.minuteField;
            const typed=String(field.value||'');let ink=null;
            if(field.tagName==='TEXTAREA')ink=await read(JSON.stringify(['minutes',field.dataset.minuteId,field.dataset.minuteField]));
            const inkPages=ink?.pages.filter(p=>p.strokes.length||p.text||p.objects?.length||p.background)||[];
            if(!typed.trim()&&!inkPages.length)continue;
            if(inkPages.length){await flush();pages.push(...await inkPdfPages({...ink,pages:inkPages},label,typed||label));}
            else textBuffer.push(label+'\n'+typed);
            if(pages.length>60)throw new Error('Meeting is too large for direct export. Use Print meeting with ink instead.');
          }
          await flush();if(pages.length>60)throw new Error('Meeting is too large for direct export. Use Print meeting with ink instead.');
          if(!pages.length)throw new Error('No meeting content to export.');
          await downloadPdf(pages,'PBL meeting minutes');exportMeeting.textContent='Download meeting PDF';
        }catch(error){alert(error.message||'Unable to generate meeting PDF.');exportMeeting.textContent='Download meeting PDF';}
        finally{exportMeeting.disabled=false;}
      },bar);
    }
    for(const field of fields)if(field.dataset.rich==='true')addFormatting(field);
    document.querySelector('#view').prepend(bar);
    if (mode === 'typing') return;
    for (const el of fields) {
      const toolbar = el.closest('.rich-field')?.querySelector('.rich-toolbar');
      const host = element('div', '', 'ink-editor');
      // Leave the original label and editor in place, preserving all typed data.
      el.after(host); el.hidden = true;
      if (toolbar) toolbar.hidden = true;
      const instance = { el, toolbar, host, destroy: () => host.remove() };
      mounted.push(instance);
      const open = () => {
        if(host.dataset.open)return;
        host.dataset.open='true';
        void setup(instance, docKey(el)).catch(() => {
          if (!host.isConnected) return;
          host.textContent = 'Handwriting storage is unavailable on this device. Switch to Typing to continue.';
        });
      };
      if(page==='notebook')open();else btn('Write in this section',open,host);
    }
  }
  async function setup(instance, key) {
    const { el, host } = instance;
    host.textContent = 'Opening handwriting…';
    const doc = await read(key);
    if (!host.isConnected) return;
    host.replaceChildren();
    let n = 0, tool = 'pen', color = '#234790', width = 4, touch = false, zoom = 100;
    let gesture = null, selection = new Set(), undo = [], redo = [], frame = 0, selectedObject=null;
    const objectImages=new Map();
    const active = () => doc.pages[n];
    const tools = element('div', '', 'ink-tools'); tools.setAttribute('role', 'toolbar');
    tools.setAttribute('aria-label', 'Handwriting tools'); host.append(tools);
    const buttons = new Map();
    for (const [value, label] of [['pen','Pen'], ['pencil','Pencil'], ['highlight','Highlight'], ['erase','Eraser'], ['select','Select / move'], ['pan','Pan']]) {
      buttons.set(value, btn(label, () => { tool = value; selection.clear(); selectedObject=null;inspect();paint(); syncTools(); }, tools));
    }
    const inkColor = element('input'); inkColor.type = 'color'; inkColor.value = color; inkColor.setAttribute('aria-label','Ink colour');
    inkColor.oninput = () => { color = inkColor.value; }; tools.append(inkColor);
    const weight = element('input'); weight.type = 'range'; weight.min = '1'; weight.max = '18'; weight.value = String(width);
    weight.setAttribute('aria-label', 'Stroke thickness'); weight.oninput = () => { width = +weight.value; }; tools.append(weight);
    const touchBtn = btn('Finger writing off', () => { touch = !touch; touchBtn.textContent = 'Finger writing ' + (touch ? 'on' : 'off'); syncTools(); }, tools);
    const nav = element('div', '', 'ink-tools');
    const prev = btn('Previous', () => { n--; pageChanged(); }, nav);
    const count = element('span', '', 'ink-count'); nav.append(count);
    const next = btn('Next', () => { n++; pageChanged(); }, nav);
    btn('+ Page', () => { remember(); doc.pages.splice(n+1,0,makePage(active().paper)); n++; changed(); }, nav);
    const del = btn('Remove page', () => {
      if (doc.pages.length <= 1 || !confirm('Remove this page? You can undo the removal while the editor is open.')) return;
      remember(); doc.pages.splice(n,1); n = Math.min(n,doc.pages.length-1); changed();
    }, nav);
    const paper = element('select'); paper.setAttribute('aria-label', 'Paper template');
    for (const type of ['lined','blank','grid']) { const option = element('option',type); option.value=type; paper.append(option); }
    paper.onchange = () => { remember(); active().paper=paper.value; changed(); }; nav.append(paper);
    const undoBtn = btn('Undo', () => {
      if (!undo.length) return; redo.push({ pages:clone(doc.pages), n }); const old=undo.pop();doc.pages=old.pages;n=old.n;changed();
    }, nav);
    const redoBtn = btn('Redo', () => {
      if (!redo.length) return; undo.push({ pages:clone(doc.pages), n });const old=redo.pop();doc.pages=old.pages;n=old.n;changed();
    }, nav);
    const retry = btn('Retry save', () => { void save(doc,status).catch(()=>{}); }, nav);
    retry.setAttribute('aria-label','Retry saving handwriting');
    host.append(nav);
    const scale = element('input'); scale.type='range';scale.min='100';scale.max='200';scale.step='10';scale.value='100';scale.setAttribute('aria-label','Page zoom');
    const zoomRow = element('div','','ink-tools');zoomRow.append(element('span','Zoom'),scale);host.append(zoomRow);
    const objectRow=element('div','','ink-tools');host.append(objectRow);
    const inspector=element('div','','ink-object-inspector');inspector.hidden=true;host.append(inspector);
    const objects=()=>active().objects ||= [];
    const chosen=()=>objects().find(o=>o.id===selectedObject);
    function addObject(type,source){
      if(objects().length>=500){status.textContent='This page has reached its object limit; add another page.';return;}
      remember();const o=newObject(type);if(source)o.src=source;const offset=objects().length%8*45;o.x+=offset;o.y+=offset;objects().push(o);selectedObject=o.id;tool='select';selection.clear();syncTools();changed();
    }
    for(const [type,label] of [['text','Text box'],['box','Diagram box'],['oval','Oval'],['arrow','Arrow'],['table','Table']])btn(label,()=>addObject(type),objectRow);
    const imageFile=element('input');imageFile.type='file';imageFile.accept='image/png,image/jpeg,image/webp';imageFile.hidden=true;host.append(imageFile);
    btn('Insert image',()=>imageFile.click(),objectRow);
    imageFile.onchange=async()=>{
      const f=imageFile.files?.[0];imageFile.value='';if(!f)return;
      if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>15*1024*1024){status.textContent='Choose a PNG, JPEG or WebP image up to 15 MB.';return;}
      const originalPage=active().id,url=URL.createObjectURL(f);
      try{
        const img=await backgroundImage(url),ratio=Math.min(1,1600/Math.max(img.width,img.height)),c=element('canvas');c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        if(!host.isConnected||active().id!==originalPage)return;
        addObject('image',c.toDataURL('image/png'));
      }catch{status.textContent='Image could not be opened.';}finally{URL.revokeObjectURL(url);backgrounds.delete(url);}
    };
    function inspect(){
      const o=chosen();inspector.replaceChildren();inspector.hidden=!o;if(!o)return;
      inspector.append(element('strong',o.type==='image'?'Image properties':'Edit '+o.type));
      const controls=element('div','','ink-tools');inspector.append(controls);
      function alter(key,value){if(!chosen())return;remember();chosen()[key]=value;changed();}
      function option(label,key,values){
        const sel=element('select');sel.setAttribute('aria-label',label);for(const value of values){const option=element('option',String(value));option.value=String(value);sel.append(option);}
        sel.value=String(o[key]);sel.onchange=()=>alter(key,typeof o[key]==='number'?Number(sel.value):sel.value);controls.append(sel);
      }
      function slider(label,key,min,max){
        const input=element('input');input.type='range';input.min=String(min);input.max=String(max);input.value=String(o[key]);input.setAttribute('aria-label',label);input.onchange=()=>alter(key,Number(input.value));controls.append(element('span',label),input);
      }
      if(!['arrow','image'].includes(o.type)){
        const input=element('textarea','','ink-object-text');input.setAttribute('aria-label','Object text');input.value=o.text;input.maxLength=12000;inspector.append(input);
        // Remember once for each editing session; keep focus and save on each input.
        let started=false;input.onfocus=()=>{started=false;};input.oninput=()=>{if(!started){remember();started=true;}o.text=input.value;undoBtn.disabled=!undo.length;redoBtn.disabled=!redo.length;paint();void save(doc,status).catch(()=>{});};
        if(o.type==='table')inspector.append(element('small','Separate columns with | and rows with a new line.'));
        option('Object font','font',objectFonts);option('Object font size','size',[12,16,20,24,28,32,36,42,48,60]);option('Object alignment','align',['left','center','right']);
        for(const [label,key] of [['Bold','bold'],['Italic','italic'],['Underline','underline'],['Highlight text','highlight']]){const b=btn(label,()=>alter(key,!o[key]),controls);b.setAttribute('aria-pressed',String(o[key]));}
      }
      if(o.type!=='image'){const c=element('input');c.type='color';c.value=o.color;c.setAttribute('aria-label','Object text or outline colour');c.onchange=()=>alter('color',c.value);controls.append(c);}
      slider('Object width','w',20,Math.floor(W-o.x));slider('Object height','h',20,Math.floor(H-o.y));
      btn('Remove object',()=>{remember();active().objects=objects().filter(v=>v.id!==o.id);selectedObject=null;changed();},controls);
      btn('Done editing',()=>{selectedObject=null;inspect();paint();},controls);
    }
    if(page==='notebook'){
      const file=element('input');file.type='file';file.accept='application/pdf,image/png,image/jpeg,image/webp';file.hidden=true;host.append(file);
      const importBtn=btn('Import PDF / image',()=>file.click(),zoomRow);
      file.onchange=async()=>{
        const selected=file.files?.[0];file.value='';
        if(!selected)return;
        if(selected.size>20*1024*1024){status.textContent='Import files smaller than 20 MB.';return;}
        importBtn.disabled=true;status.textContent='Preparing annotation pages…';
        try{
          let pages=[];
          if(selected.type==='application/pdf'){
            const library=await pdfLibrary();
            const pdf=await library.getDocument({data:await selected.arrayBuffer(),isEvalSupported:false}).promise;
            try{
              if(pdf.numPages>40)throw new Error('Import up to 40 PDF pages at a time; split larger lecture files first.');
              for(let i=1;i<=pdf.numPages;i++){
                const p=await pdf.getPage(i),base=p.getViewport({scale:1});
                const factor=Math.min(W*1.5/base.width,H*1.5/base.height);
                const viewport=p.getViewport({scale:factor}),image=document.createElement('canvas');
                image.width=Math.ceil(W*1.5);image.height=Math.ceil(H*1.5);
                const cx=image.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,image.width,image.height);
                await p.render({canvasContext:cx,viewport,transform:[1,0,0,1,(image.width-viewport.width)/2,(image.height-viewport.height)/2]}).promise;
                pages.push({...makePage('blank'),background:image.toDataURL('image/jpeg',.88),sourcePage:i});
                p.cleanup();
              }
            }finally{await pdf.destroy();}
          }else if(['image/png','image/jpeg','image/webp'].includes(selected.type)){
            const url=URL.createObjectURL(selected);try{
              const img=await backgroundImage(url),image=document.createElement('canvas');image.width=W*1.5;image.height=H*1.5;
              const cx=image.getContext('2d'),sizing=Math.min(image.width/img.width,image.height/img.height);
              cx.fillStyle='#fff';cx.fillRect(0,0,image.width,image.height);cx.drawImage(img,(image.width-img.width*sizing)/2,(image.height-img.height*sizing)/2,img.width*sizing,img.height*sizing);
              pages=[{...makePage('blank'),background:image.toDataURL('image/png'),sourcePage:1}];
            }finally{URL.revokeObjectURL(url);backgrounds.delete(url);}
          }else throw new Error('Choose a PDF, PNG, JPEG or WebP file.');
          const attachmentId=uidInk();
          const attachment={id:attachmentId,name:selected.name,mime:selected.type,blob:selected};
          pages.forEach(p=>p.attachmentId=attachmentId);
          (doc.attachments ||= []).push(attachment);
          remember();doc.pages.splice(n+1,0,...pages);n++;changed();await writes;
        }catch(error){status.textContent=error instanceof Error?error.message:'Unable to import this file.';}
        finally{importBtn.disabled=false;}
      };
      btn('Original file',()=>{
        const attachment=doc.attachments?.find(a=>a.id===active().attachmentId);
        if(!attachment){status.textContent='This page is not linked to an imported file.';return;}
        const url=URL.createObjectURL(attachment.blob),a=element('a');a.href=url;a.download=attachment.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
      },zoomRow);
    }
    const scroll = element('div','','ink-scroll'), sheet = element('div','','ink-sheet'), canvas = element('canvas','','ink-canvas');
    const pixelRatio=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    canvas.width=Math.round(W*pixelRatio);canvas.height=Math.round(H*pixelRatio);canvas.setAttribute('aria-label','Handwriting paper');canvas.setAttribute('role','img');
    sheet.append(canvas);scroll.append(sheet);host.append(scroll);
    const ctx=canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.scale(pixelRatio,pixelRatio);
    const text = element('textarea','','ink-page-text');
    text.setAttribute('aria-label','Typed text on this page');text.placeholder='Optional typed notes for this page…';
    sheet.append(text);
    const status=element('span','Ready — handwriting stays on this device','ink-status');status.setAttribute('role','status');host.append(status);
    const syncStatus=element('span',doc.sync?.enabled?'Cloud sync enabled':'Cloud sync off','ink-cloud-status');syncStatus.setAttribute('role','status');host.append(syncStatus);
    if(!cloudStatus.has(key))cloudStatus.set(key,new Set());cloudStatus.get(key).add(syncStatus);
    const syncBtn=btn(doc.sync?.enabled?'Sync now':'Enable cloud sync',async()=>{
      if(!doc.sync?.enabled){
        try{
          const res=await fetch(api,{cache:'no-store'}),info=await res.json();
          if(!res.ok||!info.enabled){syncStatus.textContent=info.error||'Cloud sync is not enabled by the administrator.';return;}
          if(!confirm('Upload this private notebook document, including its typed record and attachments, to your My Medical School account? Existing records will not be overwritten.'))return;
          doc.sync={enabled:true,revision:0,dirty:true};doc.meta=captureMeta(el,key);syncBtn.textContent='Sync now';await save(doc,status);
        }catch{syncStatus.textContent='Unable to enable sync; local notes retained.';}
      }else{doc.meta=captureMeta(el,key);await save(doc,status).catch(()=>{});scheduleCloud(doc,0);}
    },zoomRow);
    btn('Stop syncing',()=>{
      if(!doc.sync?.enabled)return;doc.sync.enabled=false;clearTimeout(cloudTimers.get(key));cloudTimers.delete(key);cloudRequested.delete(key);void enqueueLocal(doc).catch(()=>{});syncBtn.textContent='Enable cloud sync';syncStatus.textContent='Cloud sync off; existing cloud copy retained';
    },zoomRow);
    if(doc.sync?.enabled)scheduleCloud(doc);
    const showTyped = btn('Show original typing field', () => {
      el.hidden=!el.hidden;
      if(instance.toolbar)instance.toolbar.hidden=el.hidden;
      showTyped.textContent=el.hidden?'Show original typing field':'Hide original typing field';
    }, zoomRow);
    const conversionPanel=element('div','','ink-conversion');conversionPanel.hidden=true;host.append(conversionPanel);
    const convertBtn=btn('Convert to text',()=>{void convert();},zoomRow);
    async function convert(){
      if(gesture)return;
      const pageId=active().id;
      const strokes=clone(active().strokes.filter(s=>!selection.size||selection.has(s.id)));
      if(!strokes.length){status.textContent='Write or select handwriting first.';return;}
      if((doc.conversions||[]).length>=40){status.textContent='This document has reached its conversion history limit.';return;}
      if(!navigator.onLine){status.textContent='Recognition needs an internet connection. Your handwriting is saved.';return;}
      convertBtn.disabled=true;
      try{
        const available=await fetch('/api/notebook/recognize',{cache:'no-store'});
        const state=await available.json();
        if(!available.ok||!state.enabled){status.textContent=state.error||'Recognition is not enabled yet.';return;}
        if(!confirm('Send only the selected ink to Google Cloud Vision for recognition? Do not send patient-identifying or sensitive material. The original ink remains on your device.'))return;
        const image=document.createElement('canvas');let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
        for(const stroke of strokes)for(const p of stroke.points){left=Math.min(left,p.x);top=Math.min(top,p.y);right=Math.max(right,p.x);bottom=Math.max(bottom,p.y);}
        const padding=28;left-=padding;top-=padding;right+=padding;bottom+=padding;
        const factor=Math.min(2,2200/Math.max(right-left,bottom-top));
        image.width=Math.max(1,Math.ceil((right-left)*factor));image.height=Math.max(1,Math.ceil((bottom-top)*factor));
        const ic=image.getContext('2d');ic.fillStyle='#fff';ic.fillRect(0,0,image.width,image.height);ic.scale(factor,factor);
        for(const stroke of strokes)drawStroke(ic,stroke,-left,-top);
        status.textContent='Recognising handwriting…';
        const r=await fetch('/api/notebook/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:image.toDataURL('image/png').split(',')[1],consent:true})});
        const result=await r.json();
        if(!r.ok){status.textContent=result.error||'Recognition failed.';return;}
        const detected=String(result.text||'');
        if(!detected.trim()){status.textContent='No readable text detected. Your ink has not changed.';return;}
        const record={id:uidInk(),pageId,created:Date.now(),originalStrokes:strokes,recognized:detected,corrected:detected};
        (doc.conversions ||= []).push(record);await save(doc,status);
        if(!host.isConnected)return;
        displayConversion(record);
      }catch{status.textContent='Recognition or saving failed. Your handwritten strokes remain unchanged.';}finally{convertBtn.disabled=false;}
    }
    function displayConversion(record){
      conversionPanel.hidden=false;conversionPanel.replaceChildren();
      conversionPanel.append(element('strong','Review converted text'),element('p','Correct recognition errors before inserting the text. Original handwriting is retained.'));
      const result=element('textarea','','ink-converted-text');result.value=record.corrected;result.setAttribute('aria-label','Review recognised handwriting');conversionPanel.append(result);
      result.onchange=()=>{record.corrected=result.value;void save(doc,status).catch(()=>{});};
      btn('Insert into paper page',()=>{
        const p=doc.pages.find(p=>p.id===record.pageId);
        if(!p){status.textContent='Original page was removed. Restore it before inserting.';return;}
        remember();record.corrected=result.value;if(result.value.length>12000){status.textContent='The conversion is too long for one text box. Insert into the typing field or split the result first.';return;}const o=newObject('text');o.text=result.value;o.w=700;o.h=450;(p.objects ||= []).push(o);n=doc.pages.indexOf(p);selectedObject=o.id;tool='select';syncTools();changed();
      },conversionPanel);
      btn('Insert into original typing field',()=>{
        record.corrected=result.value;
        if(el.dataset.rich==='true'){const paragraph=element('p',result.value);el.append(paragraph);el.dispatchEvent(new Event('input',{bubbles:true}));}
        else{el.value=[el.value,result.value].filter(Boolean).join('\n\n');el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
        if(el.hidden)showTyped.click();void save(doc,status).catch(()=>{});
      },conversionPanel);
      btn('Close review',()=>{record.corrected=result.value;void save(doc,status).catch(()=>{});conversionPanel.hidden=true;},conversionPanel);
    }
    btn('Conversion history',()=>{
      conversionPanel.hidden=false;conversionPanel.replaceChildren(element('strong','Saved recognition history'));
      const history=doc.conversions||[];
      if(!history.length)conversionPanel.append(element('p','There are no conversions yet.'));
      for(const record of history.slice().reverse())btn(new Date(record.created).toLocaleString()+' · '+record.corrected.slice(0,45),()=>displayConversion(record),conversionPanel);
      btn('Close history',()=>{conversionPanel.hidden=true;},conversionPanel);
    },zoomRow);
    const exportBtn = btn('Print / Save PDF', () => { void printDoc().catch(()=>{status.textContent='Could not generate printable pages.';}); }, zoomRow);
    exportBtn.setAttribute('aria-label','Print or save handwriting as PDF');
    const pdfBtn=btn('Download PDF',async()=>{
      pdfBtn.disabled=true;status.textContent='Preparing PDF…';
      try{const title=document.querySelector('#noteTitle')?.value||el.closest('label')?.querySelector('span')?.textContent||'Handwritten notes';await downloadPdf(await inkPdfPages(clone(doc),title,String(el.value??el.innerText??'')),title);status.textContent='PDF prepared; editable notes retained.';}
      catch(error){status.textContent=error instanceof Error?error.message:'PDF could not be generated.';}finally{pdfBtn.disabled=false;}
    },zoomRow);
    function syncTools() {
      buttons.forEach((button,value) => button.setAttribute('aria-pressed',String(value===tool)));
      touchBtn.setAttribute('aria-pressed',String(touch));
      // Pan is explicit: mobile browser touch arbitration is device-dependent.
      canvas.style.touchAction = tool==='pan'?'pan-x pan-y pinch-zoom':'none';
      canvas.style.cursor=tool==='pan'?'grab':tool==='select'?'move':'crosshair';
    }
    function remember() { undo.push({pages:clone(doc.pages),n}); if(undo.length>24)undo.shift();redo=[]; }
    let currentImage=null, currentSource=null;
    function pageChanged() {
      n=Math.max(0,Math.min(n,doc.pages.length-1));selection.clear();if(!chosen())selectedObject=null;inspect();
      count.textContent='Page '+(n+1)+' of '+doc.pages.length;
      prev.disabled=n===0;next.disabled=n===doc.pages.length-1;del.disabled=doc.pages.length<=1;
      undoBtn.disabled=!undo.length;redoBtn.disabled=!redo.length;
      paper.value=active().paper;paper.disabled=Boolean(active().background);text.value=active().text||'';
      const source=active().background||null;
      if(source!==currentSource){
        currentSource=source;currentImage=null;
        if(source)void backgroundImage(source).then(img=>{if(currentSource===source){currentImage=img;paint();}},()=>{status.textContent='Could not load the imported page background.';});
      }
      paint();
    }
    function changed() { pageChanged(); if(doc.sync?.enabled)doc.meta=captureMeta(el,key); void save(doc,status).catch(()=>{}); }
    function paint() {
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;if(!host.isConnected)return;
        drawPaper(ctx,active().paper);if(currentImage)ctx.drawImage(currentImage,0,0,W,H);
        for(const o of objects()){
          if(o.type==='image'&&!objectImages.has(o.src)){
            objectImages.set(o.src,null);void backgroundImage(o.src).then(img=>{objectImages.set(o.src,img);paint();},()=>{status.textContent='Could not load an inserted image.';});
          }
          const moving=gesture?.kind==='object'&&gesture.object===o.id;
          const shown=moving?{...o,x:clamp(o.x+gesture.dx,0,W-o.w),y:clamp(o.y+gesture.dy,0,H-o.h)}:o;
          drawObject(ctx,shown,objectImages.get(o.src));
          if(o.id===selectedObject){ctx.save();ctx.strokeStyle='#2867ce';ctx.setLineDash([6,4]);ctx.lineWidth=2;ctx.strokeRect(shown.x,shown.y,shown.w,shown.h);ctx.restore();}
        }
        active().strokes.forEach(stroke=>{
          const moving=gesture?.kind==='move'&&selection.has(stroke.id);
          drawStroke(ctx,stroke,moving?gesture.dx:0,moving?gesture.dy:0);
        });
        if(gesture?.kind==='draw')drawStroke(ctx,gesture.stroke);
        ctx.save();ctx.strokeStyle='#2867ce';ctx.lineWidth=2;ctx.setLineDash([7,5]);
        if(gesture?.kind==='select'){
          const a=gesture.start,b=gesture.end;ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
        } else if(selection.size){
          const box=selectedBounds();if(box)ctx.strokeRect(box.x-7+(gesture?.dx||0),box.y-7+(gesture?.dy||0),box.w+14,box.h+14);
        }ctx.restore();
      });
    }
    function selectedBounds(){
      const points=active().strokes.filter(s=>selection.has(s.id)).flatMap(s=>s.points);
      if(!points.length)return null;
      let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
      for(const p of points){x=Math.min(x,p.x);y=Math.min(y,p.y);r=Math.max(r,p.x);b=Math.max(b,p.y);}
      return{x,y,w:r-x,h:b-y};
    }
    function pt(event) {
      const rect=canvas.getBoundingClientRect();
      return {x:Math.max(0,Math.min(W,(event.clientX-rect.left)*W/rect.width)),
        y:Math.max(0,Math.min(H,(event.clientY-rect.top)*H/rect.height)),
        pressure:event.pointerType==='pen'&&Number.isFinite(event.pressure)?Math.max(.05,event.pressure):.5,
        time:Math.round(event.timeStamp)};
    }
    function hit(p, stroke){
      const radius=Math.max(14,stroke.width*2);
      for(let i=0;i<stroke.points.length;i++){
        const a=stroke.points[i],b=stroke.points[Math.max(0,i-1)],dx=a.x-b.x,dy=a.y-b.y;
        const f=Math.max(0,Math.min(1,((p.x-b.x)*dx+(p.y-b.y)*dy)/(dx*dx+dy*dy||1)));
        if(Math.hypot(p.x-b.x-f*dx,p.y-b.y-f*dy)<radius)return true;
      }return false;
    }
    canvas.addEventListener('pointerdown',event=>{
      if(gesture||tool==='pan'||event.button!==0||(event.pointerType==='touch'&&!touch))return;
      event.preventDefault();canvas.setPointerCapture(event.pointerId);
      const p=pt(event), id=event.pointerId;
      if(tool==='erase'){
        remember();gesture={kind:'erase',id};active().strokes=active().strokes.filter(s=>!hit(p,s));
      }else if(tool==='select'){
        const found=objects().slice().reverse().find(o=>p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h);
        if(found){selectedObject=found.id;selection.clear();remember();gesture={kind:'object',id,object:found.id,start:p,dx:0,dy:0};inspect();paint();return;}
        selectedObject=null;inspect();
        const bounds=selectedBounds();
        if(bounds&&p.x>=bounds.x-15&&p.x<=bounds.x+bounds.w+15&&p.y>=bounds.y-15&&p.y<=bounds.y+bounds.h+15){
          remember();gesture={kind:'move',id,start:p,dx:0,dy:0};
        }else{selection.clear();gesture={kind:'select',id,start:p,end:p};}
      }else{
        gesture={kind:'draw',id,stroke:{id:uidInk(),tool,color,width,points:[p]}};
      }
      paint();
    });
    canvas.addEventListener('pointermove', event=>{
      if(!gesture||gesture.id!==event.pointerId)return;event.preventDefault();
      const samples=event.getCoalescedEvents?.()||[];const events=samples.length?samples:[event];
      for(const item of events){
        const p=pt(item);
        if(gesture.kind==='draw'){
          const points=gesture.stroke.points;
          if(points.length<30000)points.push(p);
        }else if(gesture.kind==='erase')active().strokes=active().strokes.filter(s=>!hit(p,s));
        else if(gesture.kind==='select')gesture.end=p;
        else if(gesture.kind==='move'||gesture.kind==='object'){gesture.dx=p.x-gesture.start.x;gesture.dy=p.y-gesture.start.y;}
      }paint();
    });
    function finish(event) {
      if(!gesture||(event&&gesture.id!==event.pointerId))return;
      const g=gesture;gesture=null;
      if(g.kind==='draw'){
        remember();active().strokes.push(g.stroke);
      }else if(g.kind==='select'){
        const minX=Math.min(g.start.x,g.end.x),maxX=Math.max(g.start.x,g.end.x),minY=Math.min(g.start.y,g.end.y),maxY=Math.max(g.start.y,g.end.y);
        selection=new Set(active().strokes.filter(s=>s.points.some(p=>p.x>=minX&&p.x<=maxX&&p.y>=minY&&p.y<=maxY)).map(s=>s.id));paint();return;
      }else if(g.kind==='object'){
        const o=objects().find(v=>v.id===g.object);if(o){o.x=clamp(o.x+g.dx,0,W-o.w);o.y=clamp(o.y+g.dy,0,H-o.h);}
      }else if(g.kind==='move'){
        active().strokes.filter(s=>selection.has(s.id)).forEach(s=>s.points.forEach(p=>{p.x=Math.max(0,Math.min(W,p.x+g.dx));p.y=Math.max(0,Math.min(H,p.y+g.dy));}));
      }
      changed();
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,finish));
    scale.oninput=()=>{zoom=Number(scale.value);sheet.style.width=zoom+'%';};
    let textTimer=0;
    const flushText=()=>{if(textTimer){clearTimeout(textTimer);textTimer=0;void save(doc,status).catch(()=>{});}};
    text.addEventListener('input',()=>{active().text=text.value;status.textContent='Saving on device…';clearTimeout(textTimer);textTimer=setTimeout(flushText,250);});
    text.addEventListener('blur',flushText);
    window.addEventListener('pagehide',flushText);
    async function printDoc(){
      const printWindow=window.open('','_blank');
      if(!printWindow){status.textContent='Allow pop-ups to print this document.';return;}
      const out=printWindow.document;out.title='My Medical School — notebook';
      const style=out.createElement('style');style.textContent='@page{size:A4;margin:12mm}body{font:14px Arial;color:#172033}article{break-after:page}img{width:100%;max-height:230mm;object-fit:contain}p{white-space:pre-wrap}';out.head.append(style);
      const heading=out.createElement('h1');heading.textContent=document.querySelector('#noteTitle')?.value || el.closest('label')?.querySelector('span')?.textContent || el.closest('.rich-field')?.querySelector('label')?.textContent || 'Handwritten notes';out.body.append(heading);
      const typed=out.createElement('p');typed.textContent=el.value ?? el.innerText;out.body.append(typed);
      for(const p of doc.pages){
        const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const pc=c.getContext('2d');pc.scale(2,2);await renderPage(pc,p);
        const article=out.createElement('article'),img=out.createElement('img');img.src=c.toDataURL('image/png');article.append(img);
        const para=out.createElement('p');para.textContent=p.text||'';article.append(para);out.body.append(article);
      }
      Promise.all([...out.images].map(image=>image.decode().catch(()=>{}))).then(()=>{printWindow.focus();printWindow.print();});
    }
    instance.destroy=()=>{finish();flushText();cloudStatus.get(key)?.delete(syncStatus);window.removeEventListener('pagehide',flushText);if(frame)cancelAnimationFrame(frame);host.remove();};
    syncTools();pageChanged();
  }
  const previousRender=render;
  render=function(...args){clear();const value=previousRender.apply(this,args);mount();return value;};
  document.addEventListener('click',event=>{
    if(event.target.closest?.('[data-note-edit],[data-note-new],#noteCancelEdit'))queueMicrotask(()=>{if(page==='notebook')mount();});
  });
  // Typed edits update a previously opted-in snapshot without sending unrelated legacy records.
  const typingTimers=new Map();
  document.addEventListener('input',event=>{
    const el=event.target;
    if(!supported()||!el.matches?.('.rich-editor[data-save],textarea[data-save],textarea[data-minute-field]'))return;
    const key=docKey(el),meta=captureMeta(el,key);
    clearTimeout(typingTimers.get(key));
    typingTimers.set(key,setTimeout(()=>{
      typingTimers.delete(key);
      void read(key).then(doc=>{
        if(!doc.sync?.enabled)return;
        doc.meta=meta;doc.updated=Math.max(Date.now(),(doc.updated||0)+1);doc.sync.dirty=true;if(!doc.sync.conflict)cloudMessage(doc.key,navigator.onLine?'New changes queued':'Changes queued · offline');void enqueueLocal(doc).then(()=>scheduleCloud(doc)).catch(()=>{});
      }).catch(()=>{});
    },300));
  });
  window.plannerInk={
    draftId:getDraft, retireDraft,
    hasLectureInk(id){
      const doc=docs.get(JSON.stringify(['lecture',id||getDraft()]));
      return !!doc?.pages.some(p=>p.strokes.length||p.text.trim()||p.background||p.objects?.length);
    }
  };
  mount();
})();