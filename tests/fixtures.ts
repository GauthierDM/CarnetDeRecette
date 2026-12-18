import type { Recipe } from '../src/domain/Recipe';
import { emptyDraft } from '../src/domain/Recipe';

let n = 0;
export const makeRecipe = (over: Partial<Recipe> = {}): Recipe => ({
  ...emptyDraft(),
  id: `r${++n}`,
  favorite: false,
  createdAt: '2026-12-18T10:00:00.000Z',
  updatedAt: '2026-12-18T10:00:00.000Z',
  ...over,
});
