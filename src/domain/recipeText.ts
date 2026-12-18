import { splitLines } from './text';

export interface ParsedRecipe {
  readonly title: string;
  readonly ingredients: string[];
  readonly steps: string[];
  readonly notes: string;
}

const INGREDIENTS = /^ingr[ée]dients?\b/i;
const STEPS = /^(pr[ée]paration|recette|[ée]tapes?|instructions?)\b/i;
const QUANTITY = /^(\d|[½¼¾]|une?\s|quelques|pinc[ée]e|sel\b|poivre\b)/i;
const UNITS = /\b(g|kg|cl|dl|ml|l|c\.?\s?à\s?[sc]|cuill[eè]res?|verres?|sachets?|pinc[ée]e)\b/i;

/**
 * Range le texte lu sur une fiche : titre = première ligne, puis ingrédients et étapes.
 * Sans intertitre, une ligne qui commence par une quantité est un ingrédient.
 */
export function parseRecipeText(text: string): ParsedRecipe {
  const lines = splitLines(text);
  const [title = '', ...rest] = lines;
  const ingredients: string[] = [];
  const steps: string[] = [];
  let section: 'auto' | 'ingredients' | 'steps' = 'auto';
  for (const line of rest) {
    if (INGREDIENTS.test(line)) { section = 'ingredients'; continue; }
    if (STEPS.test(line)) { section = 'steps'; continue; }
    const looksLikeIngredient = QUANTITY.test(line) || (UNITS.test(line) && line.length < 40);
    if (section === 'ingredients' || (section === 'auto' && looksLikeIngredient && steps.length === 0)) ingredients.push(line);
    else steps.push(line);
  }
  return { title, ingredients, steps, notes: '' };
}
