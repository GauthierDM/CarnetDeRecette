import type { Recipe } from './Recipe';
import { normalize } from './text';

export interface RecipeFilter {
  readonly query: string;
  readonly familyId: string | null;
  readonly favoritesOnly: boolean;
}

/** Tous les mots tapés doivent apparaître dans le titre, les ingrédients ou les notes. */
export function filterRecipes(recipes: readonly Recipe[], { query, familyId, favoritesOnly }: RecipeFilter): Recipe[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return recipes
    .filter((r) => (familyId === null || r.familyId === familyId) && (!favoritesOnly || r.favorite))
    .filter((r) => {
      if (words.length === 0) return true;
      const haystack = normalize([r.title, ...r.ingredients, r.notes].join(' '));
      return words.every((w) => haystack.includes(w));
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));
}
