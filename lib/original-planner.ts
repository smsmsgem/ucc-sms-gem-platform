import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const archiveDirectory = join(process.cwd(), 'reference', 'original');

const workerRegistration = '<script>if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}</script>';
const navigationMarker = '<div class="side-label">YOUR WORKSPACE</div>';
const polish = readFile(join(process.cwd(), 'lib', 'planner-polish.css'), 'utf8');
const themeScript = readFile(join(process.cwd(), 'lib', 'planner-theme.js'), 'utf8');
const checkinScript = readFile(join(process.cwd(), 'lib', 'planner-checkin.js'), 'utf8');
const homeScript = readFile(join(process.cwd(), 'lib', 'planner-home.js'), 'utf8');
const inkScript = readFile(join(process.cwd(), 'lib', 'planner-ink.js'), 'utf8');
const inkStyle = readFile(join(process.cwd(), 'lib', 'planner-ink.css'), 'utf8');
const homeStyle = readFile(join(process.cwd(), 'lib', 'planner-home.css'), 'utf8');
const source = readFile(join(archiveDirectory, 'index.html'), 'utf8');

function scriptValue(value: unknown) {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

export async function plannerHtml(account: { namespace: string; name: string; admin: boolean }, nonce: string) {
  const original = await source;
  if (!original.includes(workerRegistration) || !original.includes(navigationMarker)) {
    throw new Error('The original planner archive has changed. Review the authenticated adapter.');
  }
  const accountLinks = `<nav class="nav legacy-account" aria-label="Account">
    <a class="legacy-account-link" href="/exam-prep">Exam Prep</a>
 ${account.admin ? '<a class="legacy-account-link" href="/admin">Admin Console</a>' : ''}
    <form action="/planner/sign-out" method="post" id="legacy-sign-out"><button type="submit">Sign out</button></form>
  </nav>`;
  const bootSkeleton = `<div id="plannerBootSkeleton" class="planner-boot-skeleton" role="status" aria-label="Loading workspace"><div class="boot-sidebar" aria-hidden="true"><div class="boot-bar boot-brand"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav short"></div></div><div class="boot-main"><div class="boot-topbar"><div class="boot-circle boot-menu-circle"></div><div class="boot-pill boot-search"></div><div class="boot-top-right"><div class="boot-circle"></div><div class="boot-circle"></div></div></div><div class="boot-content"><div class="boot-hero"><div class="boot-bar boot-salute"></div><div class="boot-bar boot-title"></div><div class="boot-bar boot-sub"></div></div><div class="boot-inspiration"><div class="boot-bar boot-insp-pill"></div><div class="boot-insp-copy"><div class="boot-bar boot-insp-title"></div><div class="boot-bar boot-insp-line"></div></div></div><div class="boot-word-bar"></div><div class="boot-cmd-grid"><div class="boot-surface"><div class="boot-bar boot-card-h"></div><div class="boot-bar boot-line"></div><div class="boot-bar boot-line short"></div></div><div class="boot-surface"><div class="boot-bar boot-card-h"></div><div class="boot-bar boot-line"></div><div class="boot-bar boot-line short"></div></div></div><div class="boot-pbl-surface"><div class="boot-pbl-head"><div class="boot-bar boot-card-h"></div></div><div class="boot-pbl-cols"><div class="boot-pbl-col"><div class="boot-bar boot-line"></div><div class="boot-bar boot-line short"></div></div><div class="boot-pbl-col"><div class="boot-bar boot-line"></div><div class="boot-bar boot-line short"></div></div></div></div><div class="boot-workspace"><div class="boot-section-head"><div class="boot-bar boot-sec-title"></div><div class="boot-bar boot-sec-link"></div></div><div class="boot-ws-row"><div class="boot-ws-card"></div><div class="boot-ws-card"></div><div class="boot-ws-card"></div><div class="boot-ws-card"></div></div></div></div><div class="boot-dock" aria-hidden="true"><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div></div></div></div>`;
  const bootstrap = `<script nonce="${nonce}">
    const { namespace: plannerNamespace, name: plannerAccountName } = ${scriptValue(account)};
    const plannerStorage = window.localStorage;
    const plannerActiveKey = 'saint-alice-original-active';
    const plannerPrefix = 'saint-alice-original:' + plannerNamespace + ':';
    const plannerPalettes = {
      pink: { mode: 'light', bg: '#fdf6f9', surface: '#ffffff', soft: '#faeaf2', text: '#2e1c27', muted: '#6d5263', line: '#efd9e4', accent: '#c83e7b', onAccent: '#ffffff', hero: '#ea7fb0', word: '#8d2555' },
      blue: { mode: 'light', bg: '#f4f7fc', surface: '#ffffff', soft: '#edf2fc', text: '#1e2c45', muted: '#586982', line: '#dce4f0', accent: '#3159c8', onAccent: '#ffffff', hero: '#7899ed', word: '#224c89' },
      teal: { mode: 'light', bg: '#f1f8f6', surface: '#ffffff', soft: '#e4f2ed', text: '#193c37', muted: '#506f66', line: '#d4e5df', accent: '#087568', onAccent: '#ffffff', hero: '#53ac9d', word: '#14594f' },
      lavender: { mode: 'light', bg: '#f7f5fc', surface: '#ffffff', soft: '#efeafb', text: '#322746', muted: '#6b607c', line: '#e2dcee', accent: '#6c4cc1', onAccent: '#ffffff', hero: '#a28adf', word: '#533982' },
      rose: { mode: 'dark', bg: '#191117', surface: '#241921', soft: '#32222d', text: '#f9edf3', muted: '#ccaec0', line: '#46313f', accent: '#f490ba', onAccent: '#2a0d1c', hero: '#7a2e55', word: '#5e2141' },
      midnight: { mode: 'dark', bg: '#101725', surface: '#192336', soft: '#233149', text: '#e8eefb', muted: '#b3bfd4', line: '#33425c', accent: '#acc3ff', onAccent: '#112448', hero: '#253f79', word: '#243e74' },
      forest: { mode: 'dark', bg: '#0b1d1b', surface: '#142d29', soft: '#1f3d37', text: '#e4f6ef', muted: '#a6c7bd', line: '#33554b', accent: '#83dbc3', onAccent: '#10382e', hero: '#23594d', word: '#195748' },
      charcoal: { mode: 'dark', bg: '#191a20', surface: '#24262d', soft: '#30333d', text: '#f1f0f6', muted: '#b8bbc9', line: '#454650', accent: '#c6b5ff', onAccent: '#31224e', hero: '#4f416d', word: '#493968' }
    };
    (function () {
      const root = document.documentElement;
      root.classList.add('planner-booting');
      let key = 'pink';
      try {
        const saved = plannerStorage.getItem(plannerPrefix + 'palette') || plannerStorage.getItem('mms-palette');
        if (saved && Object.hasOwn(plannerPalettes, saved)) key = saved;
      } catch {}
      const palette = plannerPalettes[key];
      root.dataset.palette = key;
      root.dataset.theme = palette.mode;
      root.dataset.style = 'palette';
      root.style.colorScheme = palette.mode;
      for (const [token, value] of Object.entries(palette)) {
        if (token !== 'mode') root.style.setProperty('--app-' + token.replace(/[A-Z]/g, x => '-' + x.toLowerCase()), value);
      }
      const deepPage = new URLSearchParams(location.search).get('page');
      if (deepPage && deepPage !== 'dashboard') {
        root.classList.add('planner-boot-subpage');
      }
      setTimeout(() => {
        root.classList.remove('planner-booting', 'planner-boot-subpage');
        document.getElementById('plannerBootSkeleton')?.remove();
      }, 3500);
      try {
        const h = location.hostname;
        if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.run.app')) {
          if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
          if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
        }
      } catch {}
    })();
    const localStorage = {
      getItem(key) { return plannerStorage.getItem(plannerPrefix + key); },
      setItem(key, value) { plannerStorage.setItem(plannerPrefix + key, value); }
    };
    const indexedDB = {
      open(name, version) { return window.indexedDB.open(plannerPrefix + name, version); }
    };
    window.addEventListener('storage', event => {
      if (event.key === plannerActiveKey && event.newValue !== plannerNamespace) location.reload();
    });
    window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    plannerStorage.setItem(plannerActiveKey, plannerNamespace);
    document.addEventListener('submit', event => {
      if (event.target.id === 'legacy-sign-out') plannerStorage.removeItem(plannerActiveKey);
    });
    document.addEventListener('error', event => {
      if (event.target instanceof HTMLImageElement && event.target.parentElement?.classList.contains('book-cover-image')) {
        event.target.style.display = 'none';
        event.target.parentElement.classList.add('cover-fallback');
      } else if (event.target instanceof HTMLImageElement && event.target.classList.contains('home-inspiration-img')) {
        event.target.style.display = 'none';
      }
    }, true);
  </script>`;
  const bootStyle = `
    html.planner-booting body{overflow:hidden}
    html.planner-booting .layout{opacity:0!important;visibility:hidden!important;pointer-events:none!important}
    html.planner-boot-subpage .boot-content{display:none}
    html.planner-boot-subpage .boot-main{background:var(--app-bg,#fdf6f9)!important}
    .planner-boot-skeleton{position:fixed;inset:0;z-index:9999;display:flex;background:var(--app-bg,#fdf6f9);opacity:1;transition:opacity .22s ease;overflow:hidden}
    .planner-boot-skeleton.is-hidden{opacity:0;pointer-events:none}
    .boot-sidebar{width:252px;flex-shrink:0;background:var(--app-surface,#fff);border-right:1px solid var(--app-line,#efd9e4);padding:22px 18px;display:flex;flex-direction:column;gap:14px}
    .boot-main{flex:1;min-width:0;display:flex;flex-direction:column;background:radial-gradient(circle at 88% 0%,color-mix(in srgb,var(--app-hero,#ea7fb0) 55%,transparent) 0%,transparent 48%),linear-gradient(180deg,var(--app-accent,#c83e7b) 0%,var(--app-hero,#ea7fb0) 170px,color-mix(in srgb,var(--app-hero,#ea7fb0) 30%,var(--app-bg,#fdf6f9)) 295px,var(--app-bg,#fdf6f9) 420px);background-repeat:no-repeat}
    html[data-theme="dark"] .boot-main{background:radial-gradient(circle at 88% 0%,color-mix(in srgb,var(--app-accent,#acc3ff) 26%,transparent) 0%,transparent 48%),linear-gradient(180deg,var(--app-hero,#253f79) 0%,color-mix(in srgb,var(--app-hero,#253f79) 58%,var(--app-bg,#101725)) 170px,color-mix(in srgb,var(--app-hero,#253f79) 18%,var(--app-bg,#101725)) 295px,var(--app-bg,#101725) 420px);background-repeat:no-repeat}
    .boot-topbar{height:64px;padding:10px 24px;display:flex;align-items:center;justify-content:space-between;gap:14px}
    .boot-top-right{display:flex;gap:12px;flex-shrink:0}
    .boot-circle{width:42px;height:42px;border-radius:50%;background:#ffffff30;flex-shrink:0}
    .boot-menu-circle{display:none}
    .boot-content{width:100%;max-width:1280px;margin:0 auto;padding:8px 32px 48px}
    .boot-hero{padding:6px 0 20px}
    .boot-bar,.boot-pill,.boot-card,.boot-ws-card{position:relative;overflow:hidden}
    .boot-bar::after,.boot-pill::after,.boot-card::after,.boot-ws-card::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent 0%,#ffffff2e 50%,transparent 100%);animation:bootShimmer 1.35s infinite}
    @keyframes bootShimmer{100%{transform:translateX(100%)}}
    .boot-brand{height:24px;width:72%;border-radius:8px;background:var(--app-soft,#faeaf2);margin-bottom:18px}
    .boot-nav{height:36px;width:100%;border-radius:10px;background:var(--app-soft,#faeaf2)}
    .boot-nav.short{width:76%}
    .boot-salute{height:16px;width:130px;border-radius:7px;background:#ffffff30}
    .boot-title{height:34px;width:280px;max-width:85%;margin-top:6px;border-radius:10px;background:#ffffff3d}
    .boot-sub{height:15px;width:210px;max-width:72%;margin-top:8px;border-radius:8px;background:#ffffff2b}
    .boot-search{flex:1;height:42px;max-width:460px;border-radius:999px;background:#ffffff30}
    .boot-inspiration{display:flex;flex-direction:column;justify-content:space-between;min-height:286px;padding:22px 28px 26px;border-radius:26px;margin-bottom:18px;background:var(--app-soft,#faeaf2);border:1px solid var(--app-line,#efd9e4);overflow:hidden}
    .boot-insp-pill{height:25px;width:146px;border-radius:999px;background:var(--app-accent,#c83e7b)}
    .boot-insp-copy{display:flex;flex-direction:column;gap:10px;max-width:440px}
    .boot-insp-title{height:28px;width:230px;max-width:85%;border-radius:8px;background:var(--app-surface,#fff)}
    .boot-insp-line{height:14px;width:300px;max-width:95%;border-radius:6px;background:var(--app-surface,#fff);opacity:.85}
    .boot-word-bar{height:84px;border-radius:24px;margin-bottom:18px;background:linear-gradient(125deg,var(--app-word,#8d2555) 0%,var(--app-accent,#c83e7b) 56%,var(--app-hero,#ea7fb0) 100%);opacity:.86;position:relative;overflow:hidden}
    .boot-word-bar::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent 0%,#ffffff26 50%,transparent 100%);animation:bootShimmer 1.35s infinite}
    .boot-cmd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
    .boot-surface{min-height:190px;border-radius:24px;background:var(--app-surface,#fff);border:1px solid var(--app-line,#efd9e4);padding:22px 24px;display:flex;flex-direction:column;gap:14px}
    .boot-card-h{height:18px;width:48%;max-width:170px;border-radius:6px;background:var(--app-soft,#faeaf2)}
    .boot-line{height:14px;width:82%;border-radius:6px;background:var(--app-soft,#faeaf2)}
    .boot-line.short{width:58%}
    .boot-pbl-surface{margin-top:18px;border-radius:24px;background:var(--app-surface,#fff);border:1px solid var(--app-line,#efd9e4);overflow:hidden}
    .boot-pbl-head{padding:18px 22px;border-bottom:1px solid var(--app-line,#efd9e4)}
    .boot-pbl-cols{display:grid;grid-template-columns:1.08fr .92fr}
    .boot-pbl-col{padding:20px 22px;display:flex;flex-direction:column;gap:12px}
    .boot-pbl-col + .boot-pbl-col{border-left:1px solid var(--app-line,#efd9e4)}
    .boot-workspace{margin-top:26px}
    .boot-section-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
    .boot-sec-title{height:20px;width:140px;border-radius:7px;background:var(--app-line,#efd9e4)}
    .boot-sec-link{height:16px;width:64px;border-radius:6px;background:var(--app-line,#efd9e4)}
    .boot-ws-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
    .boot-ws-card{min-height:122px;border-radius:20px;background:var(--app-surface,#fff);border:1px solid var(--app-line,#efd9e4)}
    .boot-dock{display:none}
    @media(max-width:1024px){
      .boot-sidebar{display:none}
      .boot-menu-circle{display:block}
      .boot-topbar{padding:10px 20px}
      .boot-content{padding:8px 20px 112px}
      .boot-ws-row{grid-template-columns:repeat(2,minmax(0,1fr))}
      .boot-dock{display:flex;align-items:center;justify-content:space-around;gap:8px;position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);width:calc(100% - 28px);max-width:440px;height:62px;padding:6px 14px;border-radius:9999px;background:color-mix(in srgb,var(--app-surface,#fff) 94%,transparent);border:1px solid var(--app-line,#efd9e4);box-shadow:0 12px 34px #0f172a1f}
      .boot-dock-pill{flex:1;height:34px;border-radius:9999px;background:var(--app-soft,#faeaf2)}
    }
    @media(max-width:860px){
      .boot-pbl-cols{grid-template-columns:1fr}
      .boot-pbl-col + .boot-pbl-col{border-left:0;border-top:1px solid var(--app-line,#efd9e4)}
    }
    @media(max-width:760px){
      .boot-cmd-grid{grid-template-columns:1fr;gap:14px}
    }
    @media(max-width:720px){
      .boot-inspiration{min-height:282px;padding:18px 18px 20px;border-radius:22px;margin-bottom:14px}
    }
    @media(max-width:600px){
      .boot-topbar{padding:10px 16px}
      .boot-content{padding:0 16px 112px}
      .boot-hero{padding:4px 0 18px}
      .boot-word-bar{height:76px;border-radius:22px;margin-bottom:14px}
      .boot-surface{min-height:158px;border-radius:22px;padding:18px}
      .boot-ws-row{gap:12px}
      .boot-ws-card{min-height:108px;border-radius:18px}
    }
    @media(prefers-reduced-motion:reduce){.planner-boot-skeleton,.planner-boot-skeleton *{transition:none!important;animation:none!important}}
  `;
  return original
    .replace(workerRegistration, '')
    .replace('<dialog class="daily-modal" id="onboarding"><div id="onboardingContent"></div></dialog>', '')
    .replace(
      'function onboardingPage(){',
      'function onboardingPage(){db.settings.onboardingComplete=true;save();return;}function _legacyOnboardingDisabled(){',
    )
    .replace(
      'setTimeout(()=>{if(!db.settings.onboardingComplete)onboardingPage();else if(!window.__briefingShownThisLaunch){window.__briefingShownThisLaunch=true;dailyBriefing();}},450);',
      'db.settings.onboardingComplete=true;setTimeout(()=>{if(!window.__briefingShownThisLaunch&&db.settings.lastDailyBriefing!==today){window.__briefingShownThisLaunch=true;dailyBriefing();}},450);',
    )
    .replace('</body></html>\\n<style>', '</body></html><style>')
    .replace("pageTitle('Your academic command centre','Your personal learning, classes, deadlines and PBL responsibilities — connected.')", "pageTitle('Home','')")
    .replaceAll('<script>', `<script nonce="${nonce}">`)
    .replace(/href="(apple-touch-icon\.png|icon-192\.png|icon-512\.png|manifest\.webmanifest)"/g, 'href="/planner/$1"')
    .replace('id="menuBtn">', 'id="menuBtn" aria-label="Open menu">')
    .replace(navigationMarker, accountLinks + navigationMarker)
    .replace('</head><body><div class="layout">', `<style>
      .legacy-account{margin-bottom:8px}
      .legacy-account-link{display:block;padding:10px 12px;color:inherit;font-weight:700}
      #legacy-sign-out button{width:100%;text-align:left}
    </style><style>${await polish}</style><style>${bootStyle}</style>${bootstrap}</head><body>${bootSkeleton}<div class="layout">`)
    .replace("profile:{name:'Josephine Jessica Ackah',preferredName:'Jess',aliases:['Jess']}", "profile:{name:plannerAccountName,preferredName:plannerAccountName.split(' ')[0],aliases:[]}")
    .replaceAll("db.profile.name='Josephine Jessica Ackah'", 'db.profile.name=plannerAccountName')
    .replaceAll("db.profile.preferredName='Jess'", "db.profile.preferredName=plannerAccountName.split(' ')[0]")
    .replaceAll("db.profile.aliases=['Jess']", 'db.profile.aliases=[]')
    .replace("if(!body.trim()||body==='<br>'){notify('Write or add something to your lecture notes first.');return;}", "if((!body.trim()||body==='<br>')&&!window.plannerInk?.hasLectureInk(id)){notify('Write or add something to your lecture notes first.');return;}")
    .replace("else db.notebook.unshift({id:uid(),title,subject,body,date:isoToday()});put('classnote_draft','');save();render();", "else db.notebook.unshift({id:window.plannerInk?.draftId()||uid(),title,subject,body,date:isoToday()});if(!id)window.plannerInk?.retireDraft();put('classnote_draft','');save();render();")
    .replace("const allowed=new Set(['P','DIV','BR','B','STRONG','I','EM','U','MARK','SPAN','UL','OL','LI','TABLE','THEAD','TBODY','TR','TD','TH','IMG']);", "const allowed=new Set(['P','DIV','BR','B','STRONG','I','EM','U','MARK','SPAN','H2','H3','UL','OL','LI','TABLE','THEAD','TBODY','TR','TD','TH','IMG']);")
    .replace("if(tag==='SPAN'&&a.name==='style'){", "if(['SPAN','P','H2','H3','LI'].includes(tag)&&a.name==='style'){")
    .replace("filter(x=>/^(color|background-color)\\s*:\\s*(#[0-9a-f]{3,8}|rgb\\([0-9, .%]+\\)|[a-z]+)$/i.test(x));", "filter(x=>/^(color|background-color)\\s*:\\s*(#[0-9a-f]{3,8}|rgb\\([0-9, .%]+\\)|[a-z]+)$/i.test(x)||/^font-family\\s*:\\s*(Arial|Georgia|Verdana|[\"']?Times New Roman[\"']?)$/i.test(x)||/^font-size\\s*:\\s*(small|medium|large|x-large|(?:1[0-9]|2[0-9]|3[0-2])px)$/i.test(x)||/^text-align\\s*:\\s*(left|center|right|justify)$/i.test(x)||/^font-weight\\s*:\\s*(normal|bold|[1-9]00)$/i.test(x)||/^font-style\\s*:\\s*(normal|italic)$/i.test(x)||/^text-decoration(-line)?\\s*:\\s*underline$/i.test(x));")
    .replaceAll('window.pdfjsLib.getDocument({', 'window.pdfjsLib.getDocument({isEvalSupported:false,')
    .concat(`<style>${await homeStyle}</style><script nonce="${nonce}">${await themeScript}</script><script nonce="${nonce}">${await homeScript}</script><script nonce="${nonce}">${await checkinScript}</script><style>${await inkStyle}</style><script nonce="${nonce}">${await inkScript}</script>`)
    .replace(' onerror="this.style.display=\'none\';this.parentElement.classList.add(\'cover-fallback\')"', '');
}
