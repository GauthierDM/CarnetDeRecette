const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const LEADING = /^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾⅓⅔]|\d+\s*[½¼¾⅓⅔])/;

function parse(token: string): number {
  const t = token.replace(/\s/g, '').replace(',', '.');
  const unicode = t.slice(-1);
  if (unicode in FRACTIONS) return (t.length > 1 ? Number(t.slice(0, -1)) : 0) + (FRACTIONS[unicode] ?? 0);
  const [num, den] = t.split('/');
  return den === undefined ? Number(num) : Number(num) / Number(den);
}

const UNIT = /^\s*(g|gr|kg|mg|cl|dl|ml|l|litres?|c\.?\s?à|cuill|tasses?|verres?|bols?|pots?)\b/i;

/** Un poids ou un volume s'arrondit joliment ; un nombre de choses (œufs, pâtes) reste entier ou demi. */
function round(n: number, measured: boolean): number {
  if (!measured) return n < 1 ? 0.5 : Math.round(n);
  if (n >= 100) return Math.round(n / 10) * 10;
  if (n >= 20) return Math.round(n / 5) * 5;
  return n >= 10 ? Math.round(n) : Math.round(n * 4) / 4;
}

const format = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }).replace(/\u202f|\u00a0/g, ' ');

/** « 200 g de farine » × 1,5 → « 300 g de farine ». Une ligne sans nombre au début reste telle quelle. */
export function scaleIngredient(line: string, factor: number): string {
  if (factor === 1) return line;
  const match = LEADING.exec(line.trim());
  if (match === null) return line;
  const value = parse(match[0]);
  if (!Number.isFinite(value) || value === 0) return line;
  const rest = line.trim().slice(match[0].length);
  return format(round(value * factor, UNIT.test(rest))) + rest;
}
