/* One palette source for the header, settings and every planner screen. */
(() => {
  const palettes = {
    pink: { name: 'Pink', mode: 'light', bg: '#fdf6f9', surface: '#ffffff', soft: '#faeaf2', text: '#2e1c27', muted: '#6d5263', line: '#efd9e4', accent: '#c83e7b', onAccent: '#ffffff', hero: '#ea7fb0', word: '#8d2555' },
    blue: { name: 'Blue', mode: 'light', bg: '#f4f7fc', surface: '#ffffff', soft: '#edf2fc', text: '#1e2c45', muted: '#586982', line: '#dce4f0', accent: '#3159c8', onAccent: '#ffffff', hero: '#7899ed', word: '#224c89' },
    teal: { name: 'Teal', mode: 'light', bg: '#f1f8f6', surface: '#ffffff', soft: '#e4f2ed', text: '#193c37', muted: '#506f66', line: '#d4e5df', accent: '#087568', onAccent: '#ffffff', hero: '#53ac9d', word: '#14594f' },
    lavender: { name: 'Lavender', mode: 'light', bg: '#f7f5fc', surface: '#ffffff', soft: '#efeafb', text: '#322746', muted: '#6b607c', line: '#e2dcee', accent: '#6c4cc1', onAccent: '#ffffff', hero: '#a28adf', word: '#533982' },
    rose: { name: 'Rose Dark', mode: 'dark', bg: '#191117', surface: '#241921', soft: '#32222d', text: '#f9edf3', muted: '#ccaec0', line: '#46313f', accent: '#f490ba', onAccent: '#2a0d1c', hero: '#7a2e55', word: '#5e2141' },
    midnight: { name: 'Midnight Blue', mode: 'dark', bg: '#101725', surface: '#192336', soft: '#233149', text: '#e8eefb', muted: '#b3bfd4', line: '#33425c', accent: '#acc3ff', onAccent: '#112448', hero: '#253f79', word: '#243e74' },
    forest: { name: 'Deep Teal', mode: 'dark', bg: '#0b1d1b', surface: '#142d29', soft: '#1f3d37', text: '#e4f6ef', muted: '#a6c7bd', line: '#33554b', accent: '#83dbc3', onAccent: '#10382e', hero: '#23594d', word: '#195748' },
    charcoal: { name: 'Charcoal', mode: 'dark', bg: '#191a20', surface: '#24262d', soft: '#30333d', text: '#f1f0f6', muted: '#b8bbc9', line: '#454650', accent: '#c6b5ff', onAccent: '#31224e', hero: '#4f416d', word: '#493968' },
  };

  function selected() {
    if (Object.hasOwn(palettes, db.settings.palette)) return db.settings.palette;
    const dark = db.settings.appearance === 'dark' || db.settings.interfaceStyle === 'masculine'
      || (db.settings.appearance === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    return dark ? 'midnight' : 'pink';
  }

  // The old interface style forced midnight even after switching to light.
  // Replace it, rather than layering another independent toggle on top.
  applyAppearance = function () {
    const key = selected();
    const palette = palettes[key];
    const root = document.documentElement;
    root.dataset.palette = key;
    root.dataset.theme = palette.mode;
    root.dataset.style = 'palette';
    root.style.colorScheme = palette.mode;
    for (const [token, value] of Object.entries(palette)) {
      if (token !== 'name' && token !== 'mode') root.style.setProperty('--app-' + token.replace(/[A-Z]/g, x => '-' + x.toLowerCase()), value);
    }
    root.style.setProperty('--user-accent', palette.accent);
    try {
      localStorage.setItem('palette', key);
      window.localStorage.setItem('mms-palette', key);
    } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.bg);
    document.querySelectorAll('[data-palette-choice]').forEach(input => { input.checked = input.value === key; });
    const activeLabel = document.getElementById('themeActiveLabel');
    if (activeLabel) activeLabel.textContent = `${palette.name} · ${palette.mode === 'light' ? 'Light' : 'Dark'}`;
  };

  function choose(key) {
    if (!Object.hasOwn(palettes, key)) return;
    db.settings.palette = key;
    db.settings.appearance = palettes[key].mode;
    db.settings.interfaceStyle = 'palette';
    db.settings.accentColor = palettes[key].accent;
    save();
    applyAppearance();
  }

  const sunIcon = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
  const moonIcon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  const checkIcon = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>`;
  const closeIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>`;

  function options(prefix) {
    return ['light', 'dark'].map(mode => `<fieldset class="palette-group">
      <legend><span class="palette-legend-ico" aria-hidden="true">${mode === 'light' ? sunIcon : moonIcon}</span>${mode === 'light' ? 'Light themes' : 'Dark themes'}</legend>
      <div class="palette-options">${Object.entries(palettes).filter(([, p]) => p.mode === mode).map(([key, p]) => `<label class="palette-option">
        <input type="radio" name="${prefix}-palette" value="${key}" data-palette-choice ${selected() === key ? 'checked' : ''}>
        <span class="palette-preview" data-preview-mode="${p.mode}" style="--preview-bg:${p.bg};--preview-surface:${p.surface};--preview-soft:${p.soft};--preview-line:${p.line};--preview-accent:${p.accent};--preview-hero:${p.hero};--preview-word:${p.word}" aria-hidden="true">
          <i class="pp-pill"></i>
          <i class="pp-wide"></i>
          <i class="pp-half"></i>
          <i class="pp-half"></i>
        </span>
        <span class="palette-meta">
          <span class="palette-name">${p.name}</span>
          <span class="palette-check" aria-hidden="true">${checkIcon}</span>
        </span>
      </label>`).join('')}</div>
    </fieldset>`).join('');
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'themeDialog';
  dialog.className = 'theme-dialog';
  dialog.setAttribute('aria-labelledby', 'themeTitle');
  dialog.innerHTML = `<div class="theme-dialog-inner">
    <header class="theme-banner">
      <div class="surface-head">
        <div class="theme-title-group">
          <h2 id="themeTitle">Choose a theme</h2>
          <p class="theme-description" id="themeActiveLabel">Pink · Light</p>
        </div>
        <button type="button" class="icon-btn theme-close" id="closeThemesBtn" aria-label="Close themes">${closeIcon}</button>
      </div>
    </header>
    <div class="theme-dialog-body">
      ${options('header')}
      <div class="theme-dialog-foot">
        <button type="button" class="button primary theme-done" id="doneThemesBtn">Done</button>
      </div>
    </div>
  </div>`;
  document.body.append(dialog);
  dialog.querySelector('#closeThemesBtn').onclick = () => dialog.close();
  dialog.querySelector('#doneThemesBtn').onclick = () => dialog.close();
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.addEventListener('change', event => {
    if (event.target.matches('[data-palette-choice]')) choose(event.target.value);
  });
  window.mmsThemes = {
    open() { applyAppearance(); dialog.showModal(); dialog.querySelector('#closeThemesBtn')?.focus(); },
    settings(container) {
      container.innerHTML = `<h3>Themes</h3>${options('settings')}`;
      applyAppearance();
    },
  };
  applyAppearance();
})();
