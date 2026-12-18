import type { Recipe } from '../../domain/Recipe';

export interface RecipeRepository {
  all(): Promise<Recipe[]>;
  get(id: string): Promise<Recipe | undefined>;
  save(recipe: Recipe): Promise<void>;
  saveMany(recipes: readonly Recipe[]): Promise<void>;
  delete(id: string): Promise<void>;
}
