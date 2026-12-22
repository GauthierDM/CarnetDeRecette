import { formatMinutes, type Recipe } from './Recipe';

/** La recette en texte simple, lisible dans un SMS ou sur WhatsApp. */
export function toShareText(r: Recipe): string {
  const facts = [
    r.servings === null ? '' : `Pour ${r.servings} personne${r.servings > 1 ? 's' : ''}`,
    r.prepMinutes === null ? '' : `Préparation : ${formatMinutes(r.prepMinutes)}`,
    r.cookMinutes === null ? '' : `Cuisson : ${formatMinutes(r.cookMinutes)}`,
  ].filter(Boolean).join('\n');
  return [
    r.title,
    facts,
    r.ingredients.length === 0 ? '' : ['Ingrédients', ...r.ingredients.map((i) => `- ${i}`)].join('\n'),
    r.steps.length === 0 ? '' : ['Étapes', ...r.steps.map((s, i) => `${i + 1}. ${s}`)].join('\n'),
    r.notes === '' ? '' : `Notes\n${r.notes}`,
    r.sourceUrl ?? '',
  ].filter(Boolean).join('\n\n');
}
