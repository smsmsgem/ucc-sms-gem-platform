export type PaletteKey = 'pink' | 'blue' | 'teal' | 'lavender' | 'rose' | 'midnight' | 'forest' | 'charcoal';

export type Palette = {
  key: PaletteKey;
  name: string;
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  soft: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  onAccent: string;
  hero: string;
  word: string;
};

export const PALETTES: Record<PaletteKey, Palette> = {
  pink: { key: 'pink', name: 'Pink', mode: 'light', bg: '#fdf6f9', surface: '#ffffff', soft: '#faeaf2', text: '#2e1c27', muted: '#6d5263', line: '#efd9e4', accent: '#c83e7b', onAccent: '#ffffff', hero: '#ea7fb0', word: '#8d2555' },
  blue: { key: 'blue', name: 'Blue', mode: 'light', bg: '#f4f7fc', surface: '#ffffff', soft: '#edf2fc', text: '#1e2c45', muted: '#586982', line: '#dce4f0', accent: '#3159c8', onAccent: '#ffffff', hero: '#7899ed', word: '#224c89' },
  teal: { key: 'teal', name: 'Teal', mode: 'light', bg: '#f1f8f6', surface: '#ffffff', soft: '#e4f2ed', text: '#193c37', muted: '#506f66', line: '#d4e5df', accent: '#087568', onAccent: '#ffffff', hero: '#53ac9d', word: '#14594f' },
  lavender: { key: 'lavender', name: 'Lavender', mode: 'light', bg: '#f7f5fc', surface: '#ffffff', soft: '#efeafb', text: '#322746', muted: '#6b607c', line: '#e2dcee', accent: '#6c4cc1', onAccent: '#ffffff', hero: '#a28adf', word: '#533982' },
  rose: { key: 'rose', name: 'Rose Dark', mode: 'dark', bg: '#191117', surface: '#241921', soft: '#32222d', text: '#f9edf3', muted: '#ccaec0', line: '#46313f', accent: '#f490ba', onAccent: '#2a0d1c', hero: '#7a2e55', word: '#5e2141' },
  midnight: { key: 'midnight', name: 'Midnight Blue', mode: 'dark', bg: '#101725', surface: '#192336', soft: '#233149', text: '#e8eefb', muted: '#b3bfd4', line: '#33425c', accent: '#acc3ff', onAccent: '#112448', hero: '#253f79', word: '#243e74' },
  forest: { key: 'forest', name: 'Deep Teal', mode: 'dark', bg: '#0b1d1b', surface: '#142d29', soft: '#1f3d37', text: '#e4f6ef', muted: '#a6c7bd', line: '#33554b', accent: '#83dbc3', onAccent: '#10382e', hero: '#23594d', word: '#195748' },
  charcoal: { key: 'charcoal', name: 'Charcoal', mode: 'dark', bg: '#191a20', surface: '#24262d', soft: '#30333d', text: '#f1f0f6', muted: '#b8bbc9', line: '#454650', accent: '#c6b5ff', onAccent: '#31224e', hero: '#4f416d', word: '#493968' },
};

export const PALETTE_LIST: Palette[] = Object.values(PALETTES);

export function isPaletteKey(value: unknown): value is PaletteKey {
  return typeof value === 'string' && Object.hasOwn(PALETTES, value);
}

export function readStoredPalette(): PaletteKey {
  if (typeof window === 'undefined') return 'pink';
  try {
    const shared = window.localStorage.getItem('mms-palette');
    if (isPaletteKey(shared)) return shared;
    const activeNs = window.localStorage.getItem('saint-alice-original-active');
    if (activeNs) {
      const scoped = window.localStorage.getItem(`saint-alice-original:${activeNs}:palette`);
      if (isPaletteKey(scoped)) return scoped;
    }
  } catch {
    // Ignore storage restrictions
  }
  return 'pink';
}

export function writeStoredPalette(key: PaletteKey) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('mms-palette', key);
    const activeNs = window.localStorage.getItem('saint-alice-original-active');
    if (activeNs) {
      window.localStorage.setItem(`saint-alice-original:${activeNs}:palette`, key);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function applyPaletteToDocument(key: PaletteKey) {
  if (typeof document === 'undefined') return;
  const palette = PALETTES[key] ?? PALETTES.pink;
  const root = document.documentElement;
  root.dataset.palette = palette.key;
  root.dataset.theme = palette.mode;
  root.style.colorScheme = palette.mode;
  root.style.setProperty('--app-bg', palette.bg);
  root.style.setProperty('--app-surface', palette.surface);
  root.style.setProperty('--app-soft', palette.soft);
  root.style.setProperty('--app-text', palette.text);
  root.style.setProperty('--app-muted', palette.muted);
  root.style.setProperty('--app-line', palette.line);
  root.style.setProperty('--app-accent', palette.accent);
  root.style.setProperty('--app-on-accent', palette.onAccent);
  root.style.setProperty('--app-hero', palette.hero);
  root.style.setProperty('--app-word', palette.word);
  // Keep legacy CSS vars in sync too
  root.style.setProperty('--background', palette.bg);
  root.style.setProperty('--ink', palette.text);
  root.style.setProperty('--muted', palette.muted);
  root.style.setProperty('--line', palette.line);
  root.style.setProperty('--soft', palette.soft);
  root.style.setProperty('--accent', palette.accent);
}
