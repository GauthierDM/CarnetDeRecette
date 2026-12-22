import { DomainError } from '../../domain/DomainError';
import { defaultFamilies, type Family } from '../../domain/Family';
import type { Recipe, RecipeDraft } from '../../domain/Recipe';
import { filterRecipes, type RecipeFilter } from '../../domain/search';
import type { FamilyRepository } from '../ports/FamilyRepository';
import type { PhotoStore } from '../ports/PhotoStore';
import type { RecipeRepository } from '../ports/RecipeRepository';
import type { Clock, IdGenerator } from '../ports/System';

export interface RecipeBookDeps {
  readonly recipes: RecipeRepository;
  readonly families: FamilyRepository;
  readonly photos: PhotoStore;
  readonly clock: Clock;
  readonly newId: IdGenerator;
}

export type RecipeBook = ReturnType<typeof createRecipeBook>;

export function createRecipeBook({ recipes, families, photos, clock, newId }: RecipeBookDeps) {
  const now = () => clock.now().toISOString();
  const clean = (draft: RecipeDraft): RecipeDraft => {
    const title = draft.title.trim();
    if (title === '') throw new DomainError('Donnez un titre à la recette.');
    return { ...draft, title, ingredients: draft.ingredients.filter(Boolean), steps: draft.steps.filter(Boolean) };
  };
  const require = async (id: string): Promise<Recipe> => {
    const recipe = await recipes.get(id);
    if (recipe === undefined) throw new DomainError('Recette introuvable.');
    return recipe;
  };

  const store = async (photo: Blob | null | undefined): Promise<string | null> => {
    if (photo == null) return null;
    const id = newId();
    await photos.put(id, photo);
    return id;
  };

  return {
    search: async (filter: RecipeFilter) => filterRecipes(await recipes.all(), filter),
    count: async () => (await recipes.all()).length,
    get: (id: string) => recipes.get(id),
    photo: (id: string) => photos.get(id),

    async create(draft: RecipeDraft, pictures: { card?: Blob | undefined; cover?: Blob | undefined } = {}): Promise<Recipe> {
      const cleaned = clean(draft);
      const photoId = await store(pictures.card);
      const coverPhotoId = await store(pictures.cover);
      const recipe: Recipe = { favorite: false, ...cleaned, photoId, coverPhotoId, id: newId(), createdAt: now(), updatedAt: now() };
      await recipes.save(recipe);
      return recipe;
    },

    async update(id: string, draft: RecipeDraft): Promise<Recipe> {
      const recipe: Recipe = { ...(await require(id)), ...clean(draft), updatedAt: now() };
      await recipes.save(recipe);
      return recipe;
    },

    /** Pose, remplace ou retire (null) la photo du plat. */
    async setCover(id: string, cover: Blob | null): Promise<void> {
      const recipe = await require(id);
      const coverPhotoId = await store(cover);
      await recipes.save({ ...recipe, coverPhotoId, updatedAt: now() });
      if (recipe.coverPhotoId !== null) await photos.delete(recipe.coverPhotoId);
    },

    async remove(id: string): Promise<void> {
      const recipe = await require(id);
      for (const photoId of [recipe.photoId, recipe.coverPhotoId]) if (photoId !== null) await photos.delete(photoId);
      await recipes.delete(id);
    },

    async toggleFavorite(id: string): Promise<boolean> {
      const recipe = await require(id);
      await recipes.save({ ...recipe, favorite: !recipe.favorite });
      return !recipe.favorite;
    },

    async families(): Promise<Family[]> {
      const list = await families.all();
      if (list.length > 0) return list.sort((a, b) => a.order - b.order);
      const seeded = defaultFamilies.map((f) => ({ ...f, id: newId() }));
      await families.saveMany(seeded);
      return seeded;
    },

    async addFamily(name: string): Promise<Family> {
      const trimmed = name.trim();
      if (trimmed === '') throw new DomainError('Donnez un nom à la famille.');
      const list = await families.all();
      const existing = list.find((f) => f.name.localeCompare(trimmed, 'fr', { sensitivity: 'base' }) === 0);
      if (existing !== undefined) return existing;
      const family = { id: newId(), name: trimmed, order: Math.max(-1, ...list.map((f) => f.order)) + 1 };
      await families.save(family);
      return family;
    },

    async removeFamily(id: string): Promise<void> {
      const orphans = (await recipes.all()).filter((r) => r.familyId === id);
      await recipes.saveMany(orphans.map((r) => ({ ...r, familyId: null })));
      await families.delete(id);
    },
  };
}
