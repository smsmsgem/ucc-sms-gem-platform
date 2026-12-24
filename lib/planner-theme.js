/* One palette source for the header, settings and every planner screen. */
(() => {
  const palettes = {
    blue: { name: 'Blue', mode: 'light', bg: '#f4f7fc', surface: '#ffffff', soft: '#edf2fc', text: '#1e2c45', muted: '#586982', line: '#dce4f0', accent: '#3159c8', onAccent: '#ffffff', hero: '#7899ed', word: '#224c89' },
    teal: { name: 'Teal', mode: 'light', bg: '#f1f8f6', surface: '#ffffff', soft: '#e4f2ed', text: '#193c37', muted: '#506f66', line: '#d4e5df', accent: '#087568', onAccent: '#ffffff', hero: '#53ac9d', word: '#14594f' },
    lavender: { name: 'Lavender', mode: 'light', bg: '#f7f5fc', surface: '#ffffff', soft: '#efeafb', text: '#322746', muted: '#6b607c', line: '#e2dcee', accent: '#6c4cc1', onAccent: '#ffffff', hero: '#a28adf', word: '#533982' },
    midnight: { name: 'Midnight', mode: 'dark', bg: '#101725', surface: '#192336', soft: '#233149', text: '#e8eefb', muted: '#b3bfd4', line: '#33425c', accent: '#acc3ff', onAccent: '#112448', hero: '#253f79', word: '#243e74' },
    forest: { name: 'Deep teal', mode: 'dark', bg: '#0b1d1b', surface: '#142d29', soft: '#1f3d37', text: '#e4f6ef', muted: '#a6c7bd', line: '#33554b', accent: '#83dbc3', onAccent: '#10382e', hero: '#23594d', word: '#195748' },
    charcoal: { name: 'Charcoal', mode: 'dark', bg: '#191a20', surface: '#24262d', soft: '#30333d', text: '#f1f0f6', muted: '#b8bbc9', line: '#454650', accent: '#c6b5ff', onAccent: '#31224e', hero: '#4f416d', word: '#493968' },
  };

  function selected() {
    if (Object.hasOwn(palettes, db.settings.palette)) return db.settings.palette;
    const dark = db.settings.appearance === 'dark' || db.settings.interfaceStyle === 'masculine'
      || (db.settings.appearance === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    return dark ? 'midnight' : 'blue';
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
    try { localStorage.setItem('palette', key); } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.bg);
    document.querySelectorAll('[data-palette-choice]').forEach(input => { input.checked = input.value === key; });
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

  function options(prefix) {
    return ['light', 'dark'].map(mode => `<fieldset class="palette-group"><legend>${mode === 'light' ? 'Light themes' : 'Dark themes'}</legend><div class="palette-options">${Object.entries(palettes).filter(([, p]) => p.mode === mode).map(([key, p]) => `<label class="palette-option"><input type="radio" name="${prefix}-palette" value="${key}" data-palette-choice ${selected() === key ? 'checked' : ''}><span class="palette-preview" style="--preview-bg:${p.bg};--preview-surface:${p.surface};--preview-accent:${p.accent}"><i></i><i></i><i></i></span><span>${p.name}</span></label>`).join('')}</div></fieldset>`).join('');
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'themeDialog';
  dialog.className = 'theme-dialog';
  dialog.setAttribute('aria-labelledby', 'themeTitle');
  dialog.innerHTML = `<div class="surface-head"><h2 id="themeTitle">Choose a theme</h2><button type="button" class="icon-btn" aria-label="Close themes">×</button></div><p class="theme-description">A comfortable palette for every part of your workspace.</p>${options('header')}`;
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.addEventListener('change', event => {
    if (event.target.matches('[data-palette-choice]')) choose(event.target.value);
  });
  window.mmsThemes = {
    open() { applyAppearance(); dialog.showModal(); },
    settings(container) {
      container.innerHTML = `<h3>Themes</h3>${options('settings')}`;
      applyAppearance();
    },
  };
  applyAppearance();
})();
