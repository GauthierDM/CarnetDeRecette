export const normalize = (s: string): string =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/œ/g, 'oe').toLowerCase().trim();

export const splitLines = (s: string): string[] =>
  s.split(/\r?\n/).map((l) => l.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, '').trim()).filter(Boolean);
