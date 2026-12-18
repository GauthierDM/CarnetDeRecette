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

  return {
    search: async (filter: RecipeFilter) => filterRecipes(await recipes.all(), filter),
    count: async () => (await recipes.all()).length,
    get: (id: string) => recipes.get(id),
    photo: (id: string) => photos.get(id),

    async create(draft: RecipeDraft, photo?: Blob): Promise<Recipe> {
      const photoId = photo === undefined ? draft.photoId : newId();
      if (photo !== undefined && photoId !== null) await photos.put(photoId, photo);
      const recipe: Recipe = { favorite: false, ...clean(draft), photoId, id: newId(), createdAt: now(), updatedAt: now() };
      await recipes.save(recipe);
      return recipe;
    },

    async update(id: string, draft: RecipeDraft): Promise<Recipe> {
      const recipe: Recipe = { ...(await require(id)), ...clean(draft), updatedAt: now() };
      await recipes.save(recipe);
      return recipe;
    },

    async remove(id: string): Promise<void> {
      const recipe = await require(id);
      if (recipe.photoId !== null) await photos.delete(recipe.photoId);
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
