export type RecipeOrigin = 'manual' | 'scan' | 'link' | 'idea';

/** Une fois où le plat a été cuisiné : « moins de sucre la prochaine fois ». */
export interface Cooking {
  readonly day: string;
  readonly note: string;
}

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
  /** Photos de la fiche d'origine (recto, verso…), gardées telles quelles. */
  readonly cardPhotoIds: readonly string[];
  /** Photo du plat, prise par l'utilisatrice : c'est elle qui illustre la recette. */
  readonly coverPhotoId: string | null;
  /** De la plus récente à la plus ancienne. */
  readonly cookings: readonly Cooking[];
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
  cardPhotoIds: [],
  coverPhotoId: null,
  cookings: [],
  origin,
});

type AddedSince = 'cardPhotoIds' | 'coverPhotoId' | 'cookings';
export type StoredRecipe = Omit<Recipe, AddedSince> & Partial<Pick<Recipe, AddedSince>> & { readonly photoId?: string | null };

/** Met à niveau une recette enregistrée ou sauvegardée par une version précédente (une seule photo de fiche). */
export const upgradeRecipe = ({ photoId, ...recipe }: StoredRecipe): Recipe => ({
  cardPhotoIds: photoId == null ? [] : [photoId],
  coverPhotoId: null,
  cookings: [],
  ...recipe,
});

export const photoIdsOf = (r: Recipe): string[] => (r.coverPhotoId === null ? [...r.cardPhotoIds] : [...r.cardPhotoIds, r.coverPhotoId]);

export const totalMinutes = (r: Pick<Recipe, 'prepMinutes' | 'cookMinutes'>): number | null =>
  r.prepMinutes === null && r.cookMinutes === null ? null : (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '';
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
