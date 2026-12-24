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
  const bootstrap = `<script nonce="${nonce}">
    const { namespace: plannerNamespace, name: plannerAccountName } = ${scriptValue(account)};
    const plannerStorage = window.localStorage;
    const plannerActiveKey = 'saint-alice-original-active';
    const plannerPrefix = 'saint-alice-original:' + plannerNamespace + ':';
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
    </style><style>${await polish}</style>${bootstrap}</head><body><div class="layout">`)
    .replace("profile:{name:'Josephine Jessica Ackah',preferredName:'Jess',aliases:['Jess']}", "profile:{name:plannerAccountName,preferredName:plannerAccountName.split(' ')[0],aliases:[]}")
    .replaceAll("db.profile.name='Josephine Jessica Ackah'", 'db.profile.name=plannerAccountName')
    .replaceAll("db.profile.preferredName='Jess'", "db.profile.preferredName=plannerAccountName.split(' ')[0]")
    .replaceAll("db.profile.aliases=['Jess']", 'db.profile.aliases=[]')
    .replaceAll('window.pdfjsLib.getDocument({', 'window.pdfjsLib.getDocument({isEvalSupported:false,')
    .concat(`<style>${await homeStyle}</style><script nonce="${nonce}">${await themeScript}</script><script nonce="${nonce}">${await homeScript}</script><script nonce="${nonce}">${await checkinScript}</script>`)
    .replace(' onerror="this.style.display=\'none\';this.parentElement.classList.add(\'cover-fallback\')"', '');
}
