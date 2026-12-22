export type RecipeOrigin = 'manual' | 'scan' | 'link' | 'idea';

export interface Recipe {
  readonly id: string;
  readonly title: string;
  readonly familyId: string | null;
  readonly servings: number | null;
  readonly prepMinutes: number | null;
  readonly cookMinutes: number | null;
  readonly ingredients: readonly string[];
  readonly steps: readonly string[];
  readonly notes: string;
  readonly sourceUrl: string | null;
  readonly imageUrl: string | null;
  /** Photo de la fiche d'origine (scan), gardée telle quelle. */
  readonly photoId: string | null;
  /** Photo du plat, prise par l'utilisatrice : c'est elle qui illustre la recette. */
  readonly coverPhotoId: string | null;
  readonly origin: RecipeOrigin;
  readonly favorite: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type RecipeDraft = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt' | 'favorite'> & { readonly favorite?: boolean };

export const emptyDraft = (origin: RecipeOrigin = 'manual'): RecipeDraft => ({
  title: '',
  familyId: null,
  servings: null,
  prepMinutes: null,
  cookMinutes: null,
  ingredients: [],
  steps: [],
  notes: '',
  sourceUrl: null,
  imageUrl: null,
  photoId: null,
  coverPhotoId: null,
  origin,
});

export const totalMinutes = (r: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>): number | null =>
  r.prepMinutes === null && r.cookMinutes === null ? null : (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
