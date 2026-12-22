import { defaultFamilies, type Family } from '../../domain/Family';
import type { Recipe } from '../../domain/Recipe';
import { splitLines } from '../../domain/text';
import type { FamilyRepository } from '../ports/FamilyRepository';
import type { PhotoStore } from '../ports/PhotoStore';
import type { RecipeRepository } from '../ports/RecipeRepository';
import type { Clock, IdGenerator } from '../ports/System';

interface BackupV2 {
  readonly app: 'carnet-de-recettes';
  readonly version: 2;
  readonly families: Family[];
  readonly recipes: Recipe[];
  readonly photos: Record<string, string>;
}

/** Format de l'ancienne version (localStorage « carnetRecettes »). */
interface LegacyData {
  familles?: { id: string; nom: string }[];
  categories?: { id: string; nom: string }[];
  recettes?: {
    id?: string; titre?: string; type?: string; url?: string; image?: string; famille?: string; categories?: string[];
    portions?: number | string; tempsPreparation?: number | string; tempsCuisson?: number | string;
    ingredients?: string; etapes?: string; notes?: string;
  }[];
}

const toNumber = (v: unknown): number | null => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const photoIds = (r: Recipe) => [r.photoId, r.coverPhotoId].filter((id) => id !== null);
const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export type Backup = ReturnType<typeof createBackup>;

export function createBackup(deps: {
  recipes: RecipeRepository; families: FamilyRepository; photos: PhotoStore; clock: Clock; newId: IdGenerator;
}) {
  const { recipes, families, photos, clock, newId } = deps;

  async function importLegacy(data: LegacyData): Promise<number> {
    const now = clock.now().toISOString();
    let current = await families.all();
    if (current.length === 0) {
      current = defaultFamilies.map((f) => ({ ...f, id: newId() }));
      await families.saveMany(current);
    }
    const byName = new Map(current.map((f) => [f.name.toLowerCase(), f]));
    const singular = new Map(defaultFamilies.map((f) => [f.name.toLowerCase().replace(/s$/, ''), f.name.toLowerCase()]));
    const familyFor = new Map<string, string>();
    const created: Family[] = [];
    for (const old of data.familles ?? []) {
      const key = singular.get(old.nom.toLowerCase()) ?? old.nom.toLowerCase();
      let family = byName.get(key);
      if (family === undefined) {
        family = { id: newId(), name: old.nom, order: current.length + created.length };
        created.push(family);
        byName.set(key, family);
      }
      familyFor.set(old.id, family.id);
    }
    const categoryName = new Map((data.categories ?? []).map((c) => [c.id, c.nom]));
    const imported = (data.recettes ?? []).filter((r) => (r.titre ?? '').trim() !== '').map((r): Recipe => {
      const categories = (r.categories ?? []).map((id) => categoryName.get(id)).filter(Boolean).join(', ');
      return {
        id: newId(),
        title: (r.titre ?? '').trim(),
        familyId: r.famille === undefined ? null : (familyFor.get(r.famille) ?? null),
        servings: toNumber(r.portions),
        prepMinutes: toNumber(r.tempsPreparation),
        cookMinutes: toNumber(r.tempsCuisson),
        ingredients: splitLines(r.ingredients ?? ''),
        steps: splitLines(r.etapes ?? ''),
        notes: [r.notes ?? '', categories === '' ? '' : `Catégories : ${categories}`].filter(Boolean).join('\n'),
        sourceUrl: r.url || null,
        imageUrl: r.image || null,
        photoId: null,
        coverPhotoId: null,
        origin: r.type === 'lien' ? 'link' : 'manual',
        favorite: false,
        createdAt: now,
        updatedAt: now,
      };
    });
    await families.saveMany(created);
    await recipes.saveMany(imported);
    return imported.length;
  }

  return {
    async exportJson(): Promise<string> {
      const list = await recipes.all();
      const pictures: Record<string, string> = {};
      for (const id of list.flatMap(photoIds)) {
        const blob = await photos.get(id);
        if (blob !== undefined) pictures[id] = await blobToDataUrl(blob);
      }
      const backup: BackupV2 = { app: 'carnet-de-recettes', version: 2, families: await families.all(), recipes: list, photos: pictures };
      return JSON.stringify(backup);
    },

    /** Accepte une sauvegarde de cette version ou de l'ancienne. Renvoie le nombre de recettes ajoutées. */
    async importJson(json: string): Promise<number> {
      const data = JSON.parse(json) as Partial<BackupV2> & LegacyData;
      if (data.app !== 'carnet-de-recettes') return importLegacy(data);
      const known = new Set((await recipes.all()).map((r) => r.id));
      const fresh = (data.recipes ?? [])
        .filter((r) => !known.has(r.id))
        // Les sauvegardes d'avant la photo du plat n'ont pas ce champ.
        .map((r): Recipe => ({ ...r, coverPhotoId: r.coverPhotoId ?? null }));
      await families.saveMany(data.families ?? []);
      for (const id of fresh.flatMap(photoIds)) {
        const url = data.photos?.[id];
        if (url !== undefined) await photos.put(id, await (await fetch(url)).blob());
      }
      await recipes.saveMany(fresh);
      return fresh.length;
    },

    importLegacy,
  };
}
