import Dexie, { type EntityTable, type Table } from 'dexie';
import type { Family } from '../domain/Family';
import { upgradeRecipe, type Recipe, type StoredRecipe } from '../domain/Recipe';
import type { FamilyRepository } from '../application/ports/FamilyRepository';
import type { KeyValueCache } from '../application/ports/KeyValueCache';
import type { PhotoStore } from '../application/ports/PhotoStore';
import type { RecipeRepository } from '../application/ports/RecipeRepository';

export class CarnetDatabase extends Dexie {
  public recipes!: EntityTable<Recipe, 'id'>;
  public families!: EntityTable<Family, 'id'>;
  public photos!: Table<Blob, string>;
  public cache!: Table<unknown, string>;

  public constructor(name = 'carnet-de-recettes') {
    super(name);
    this.version(1).stores({ recipes: 'id, familyId, title', families: 'id', photos: '', cache: '' });
    this.version(3).upgrade((tx) =>
      tx.table<StoredRecipe>('recipes').toCollection().modify((recipe, ref) => void (ref.value = upgradeRecipe(recipe))),
    );
  }
}

export const dexieRecipes = (db: CarnetDatabase): RecipeRepository => ({
  all: () => db.recipes.toArray(),
  get: (id) => db.recipes.get(id),
  save: async (r) => void (await db.recipes.put(r)),
  saveMany: async (list) => void (await db.recipes.bulkPut([...list])),
  delete: (id) => db.recipes.delete(id),
});

export const dexieFamilies = (db: CarnetDatabase): FamilyRepository => ({
  all: () => db.families.toArray(),
  save: async (f) => void (await db.families.put(f)),
  saveMany: async (list) => void (await db.families.bulkPut([...list])),
  delete: (id) => db.families.delete(id),
});

export const dexiePhotos = (db: CarnetDatabase): PhotoStore => ({
  put: async (id, blob) => void (await db.photos.put(blob, id)),
  get: (id) => db.photos.get(id),
  delete: (id) => db.photos.delete(id),
});

export const dexieCache = (db: CarnetDatabase): KeyValueCache => ({
  get: async <T,>(key: string) => (await db.cache.get(key)) as T | undefined,
  set: async (key, value) => void (await db.cache.put(value, key)),
});
