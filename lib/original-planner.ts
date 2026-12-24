import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const archiveDirectory = join(process.cwd(), 'reference', 'original');

const workerRegistration = '<script>if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}</script>';
const navigationMarker = '<div class="side-label">YOUR WORKSPACE</div>';
const polish = readFile(join(process.cwd(), 'lib', 'planner-polish.css'), 'utf8');
const themeScript = readFile(join(process.cwd(), 'lib', 'planner-theme.js'), 'utf8');
const checkinScript = readFile(join(process.cwd(), 'lib', 'planner-checkin.js'), 'utf8');
const homeScript = readFile(join(process.cwd(), 'lib', 'planner-home.js'), 'utf8');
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
    ${account.admin ? '<a class="legacy-account-link" href="/admin/roster">Admin Console</a>' : ''}
    <form action="/planner/sign-out" method="post" id="legacy-sign-out"><button type="submit">Sign out</button></form>
  </nav>`;
  const bootSkeleton = `<div id="plannerBootSkeleton" class="planner-boot-skeleton" role="status" aria-label="Loading workspace"><div class="boot-sidebar" aria-hidden="true"><div class="boot-bar boot-brand"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav"></div><div class="boot-bar boot-nav short"></div></div><div class="boot-main"><div class="boot-topbar"><div class="boot-circle"></div><div class="boot-top-right"><div class="boot-circle"></div><div class="boot-circle"></div></div></div><div class="boot-content"><div class="boot-hero"><div class="boot-bar boot-title"></div><div class="boot-bar boot-sub"></div><div class="boot-pill boot-search"></div></div><div class="boot-bento"><div class="boot-card boot-card-wide"><div class="boot-card-bottom"><div class="boot-card-lines"><div class="boot-bar boot-card-h"></div><div class="boot-bar boot-card-p"></div></div><div class="boot-card-arrow"></div></div></div><div class="boot-grid"><div class="boot-card"><div class="boot-card-bottom"><div class="boot-card-lines"><div class="boot-bar boot-card-h"></div><div class="boot-bar boot-card-p"></div></div><div class="boot-card-arrow sm"></div></div></div><div class="boot-card"><div class="boot-card-bottom"><div class="boot-card-lines"><div class="boot-bar boot-card-h"></div><div class="boot-bar boot-card-p"></div></div><div class="boot-card-arrow sm"></div></div></div></div></div><div class="boot-workspace"><div class="boot-section-head"><div class="boot-bar boot-sec-title"></div><div class="boot-bar boot-sec-link"></div></div><div class="boot-ws-row"><div class="boot-ws-card"></div><div class="boot-ws-card"></div><div class="boot-ws-card"></div><div class="boot-ws-card"></div></div></div></div><div class="boot-dock" aria-hidden="true"><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div><div class="boot-dock-pill"></div></div></div></div>`;
  const bootstrap = `<script nonce="${nonce}">
    const { namespace: plannerNamespace, name: plannerAccountName } = ${scriptValue(account)};
    const plannerStorage = window.localStorage;
    const plannerActiveKey = 'saint-alice-original-active';
    const plannerPrefix = 'saint-alice-original:' + plannerNamespace + ':';
    const plannerPalettes = {
      blue: { mode: 'light', bg: '#f4f7fc', surface: '#ffffff', soft: '#edf2fc', text: '#1e2c45', muted: '#586982', line: '#dce4f0', accent: '#3159c8', onAccent: '#ffffff', hero: '#7899ed', word: '#224c89' },
      teal: { mode: 'light', bg: '#f1f8f6', surface: '#ffffff', soft: '#e4f2ed', text: '#193c37', muted: '#506f66', line: '#d4e5df', accent: '#087568', onAccent: '#ffffff', hero: '#53ac9d', word: '#14594f' },
      lavender: { mode: 'light', bg: '#f7f5fc', surface: '#ffffff', soft: '#efeafb', text: '#322746', muted: '#6b607c', line: '#e2dcee', accent: '#6c4cc1', onAccent: '#ffffff', hero: '#a28adf', word: '#533982' },
      midnight: { mode: 'dark', bg: '#101725', surface: '#192336', soft: '#233149', text: '#e8eefb', muted: '#b3bfd4', line: '#33425c', accent: '#acc3ff', onAccent: '#112448', hero: '#253f79', word: '#243e74' },
      forest: { mode: 'dark', bg: '#0b1d1b', surface: '#142d29', soft: '#1f3d37', text: '#e4f6ef', muted: '#a6c7bd', line: '#33554b', accent: '#83dbc3', onAccent: '#10382e', hero: '#23594d', word: '#195748' },
      charcoal: { mode: 'dark', bg: '#191a20', surface: '#24262d', soft: '#30333d', text: '#f1f0f6', muted: '#b8bbc9', line: '#454650', accent: '#c6b5ff', onAccent: '#31224e', hero: '#4f416d', word: '#493968' }
    };
    (function () {
      const root = document.documentElement;
      root.classList.add('planner-booting');
      let key = 'blue';
      try {
        const saved = plannerStorage.getItem(plannerPrefix + 'palette');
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
      setTimeout(() => {
        root.classList.remove('planner-booting');
        document.getElementById('plannerBootSkeleton')?.remove();
      }, 3500);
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
      }
    }, true);
  </script>`;
  const bootStyle = `
    html.planner-booting body{overflow:hidden}
    html.planner-booting .layout{opacity:0!important;visibility:hidden!important;pointer-events:none!important}
    .planner-boot-skeleton{position:fixed;inset:0;z-index:9999;display:flex;background:var(--app-bg,#f4f7fc);opacity:1;transition:opacity .22s ease;overflow:hidden}
    .planner-boot-skeleton.is-hidden{opacity:0;pointer-events:none}
    .boot-sidebar{width:252px;flex-shrink:0;background:var(--app-surface,#fff);border-right:1px solid var(--app-line,#dce4f0);padding:22px 18px;display:flex;flex-direction:column;gap:14px}
    .boot-main{flex:1;min-width:0;display:flex;flex-direction:column;background:radial-gradient(circle at 88% 0%,color-mix(in srgb,var(--app-hero,#7899ed) 55%,transparent) 0%,transparent 48%),linear-gradient(180deg,var(--app-accent,#3159c8) 0%,var(--app-hero,#7899ed) 185px,color-mix(in srgb,var(--app-hero,#7899ed) 32%,var(--app-bg,#f4f7fc)) 305px,var(--app-bg,#f4f7fc) 430px);background-repeat:no-repeat}
    html[data-theme="dark"] .boot-main{background:radial-gradient(circle at 88% 0%,color-mix(in srgb,var(--app-accent,#acc3ff) 26%,transparent) 0%,transparent 48%),linear-gradient(180deg,var(--app-hero,#253f79) 0%,color-mix(in srgb,var(--app-hero,#253f79) 58%,var(--app-bg,#101725)) 185px,color-mix(in srgb,var(--app-hero,#253f79) 18%,var(--app-bg,#101725)) 305px,var(--app-bg,#101725) 430px);background-repeat:no-repeat}
    .boot-topbar{height:64px;padding:10px 24px;display:flex;align-items:center;justify-content:space-between}
    .boot-top-right{display:flex;gap:12px}
    .boot-circle{width:42px;height:42px;border-radius:50%;background:#ffffff30}
    .boot-content{width:100%;max-width:1280px;margin:0 auto;padding:8px 32px 48px}
    .boot-hero{padding:8px 0 24px}
    .boot-bar,.boot-pill,.boot-card,.boot-ws-card{position:relative;overflow:hidden}
    .boot-bar::after,.boot-pill::after,.boot-card::after,.boot-ws-card::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent 0%,#ffffff2e 50%,transparent 100%);animation:bootShimmer 1.35s infinite}
    @keyframes bootShimmer{100%{transform:translateX(100%)}}
    .boot-brand{height:24px;width:72%;border-radius:8px;background:var(--app-soft,#edf2fc);margin-bottom:18px}
    .boot-nav{height:36px;width:100%;border-radius:10px;background:var(--app-soft,#edf2fc)}
    .boot-nav.short{width:76%}
    .boot-title{height:36px;width:190px;border-radius:10px;background:#ffffff3d}
    .boot-sub{height:16px;width:230px;max-width:75%;margin-top:10px;border-radius:8px;background:#ffffff2b}
    .boot-search{height:52px;max-width:600px;margin-top:20px;border-radius:999px;background:color-mix(in srgb,var(--app-surface,#fff) 92%,transparent);box-shadow:0 10px 28px #0f172a18}
    .boot-bento{display:grid;gap:16px;margin-top:4px}
    .boot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
    .boot-card{min-height:228px;border-radius:26px;background:color-mix(in srgb,var(--app-soft,#edf2fc) 72%,var(--app-line,#dce4f0));display:flex;align-items:flex-end;padding:20px 22px}
    .boot-card-wide{min-height:256px}
    .boot-card-bottom{width:100%;display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
    .boot-card-lines{flex:1;min-width:0}
    .boot-card-h{height:18px;width:62%;max-width:180px;border-radius:6px;background:color-mix(in srgb,var(--app-surface,#fff) 55%,transparent)}
    .boot-card-p{height:12px;width:80%;max-width:220px;margin-top:8px;border-radius:6px;background:color-mix(in srgb,var(--app-surface,#fff) 38%,transparent)}
    .boot-card-arrow{width:42px;height:42px;border-radius:9999px;background:color-mix(in srgb,var(--app-surface,#fff) 75%,transparent);flex-shrink:0}
    .boot-card-arrow.sm{width:38px;height:38px}
    .boot-workspace{margin-top:28px}
    .boot-section-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
    .boot-sec-title{height:20px;width:140px;border-radius:7px;background:var(--app-line,#dce4f0)}
    .boot-sec-link{height:16px;width:64px;border-radius:6px;background:var(--app-line,#dce4f0)}
    .boot-ws-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
    .boot-ws-card{min-height:208px;border-radius:24px;background:color-mix(in srgb,var(--app-soft,#edf2fc) 72%,var(--app-line,#dce4f0))}
    .boot-dock{display:none}
    @media(max-width:1024px){
      .boot-sidebar{display:none}
      .boot-topbar{padding:10px 20px}
      .boot-content{padding:8px 20px 112px}
      .boot-ws-row{display:flex;flex-wrap:nowrap;gap:14px;margin-inline:0 -20px;padding:4px 20px 14px 0;overflow:hidden}
      .boot-ws-card{flex:0 0 222px;min-height:188px;border-radius:22px}
      .boot-dock{display:flex;align-items:center;justify-content:space-around;gap:8px;position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);width:calc(100% - 28px);max-width:440px;height:62px;padding:6px 14px;border-radius:9999px;background:color-mix(in srgb,var(--app-surface,#fff) 94%,transparent);border:1px solid var(--app-line,#dce4f0);box-shadow:0 12px 34px #0f172a1f}
      .boot-dock-pill{flex:1;height:34px;border-radius:9999px;background:var(--app-soft,#edf2fc)}
    }
    @media(max-width:600px){
      .boot-topbar{padding:10px 16px}
      .boot-content{padding:0 16px 112px}
      .boot-hero{padding:4px 0 20px}
      .boot-bento{gap:12px}
      .boot-grid{gap:12px}
      .boot-card-wide{min-height:198px;border-radius:24px;padding:16px 18px}
      .boot-card:not(.boot-card-wide){min-height:178px;aspect-ratio:1/1.06;border-radius:22px;padding:14px}
      .boot-card-arrow.sm{width:34px;height:34px}
      .boot-ws-row{margin-inline:0 -16px;padding:4px 16px 14px 0;gap:12px}
      .boot-ws-card{flex:0 0 212px;min-height:178px}
    }
    @media(prefers-reduced-motion:reduce){.planner-boot-skeleton,.planner-boot-skeleton *{transition:none!important;animation:none!important}}
  `;
  return original
    .replace(workerRegistration, '')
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
    .replaceAll('window.pdfjsLib.getDocument({', 'window.pdfjsLib.getDocument({isEvalSupported:false,')
    .concat(`<style>${await homeStyle}</style><script nonce="${nonce}">${await themeScript}</script><script nonce="${nonce}">${await homeScript}</script><script nonce="${nonce}">${await checkinScript}</script>`)
    .replace(' onerror="this.style.display=\'none\';this.parentElement.classList.add(\'cover-fallback\')"', '');
}
