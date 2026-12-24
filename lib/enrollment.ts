export const enrollmentOptions = [
  ['level-100', 'Level 100'],
  ['level-200', 'Level 200'],
  ['level-300', 'Level 300'],
  ['level-400', 'Level 400'],
  ['level-500', 'Level 500'],
  ['level-600', 'Level 600'],
  ['gem-250', 'GEM 250'],
  ['gem-300', 'GEM 300'],
] as const;

export function normalizeIndex(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const index = value.trim().toUpperCase();
  if (!/^[A-Z0-9]+(?:[/-][A-Z0-9]+)*$/.test(index) || index.length > 32) return undefined;
  const canonical = index.replaceAll('/', '');
  return canonical.length >= 4 && canonical.length <= 24 ? canonical : undefined;
}

export function autoApproveIndex(canonical: string) {
  return /^SMGEM[0-9]{6}$/.test(canonical);
}

export function displayIndex(canonical: string) {
  return canonical.replace(/^(SM)(GEM|SMS)([0-9]{2})([0-9]{4})$/, '$1/$2/$3/$4');
}

export function registrationOpen() {
  return process.env.REGISTRATION_OPEN !== '0';
}
