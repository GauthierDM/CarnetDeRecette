import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Idea, IdeaSource } from '../src/application/ports/IdeaSource';
import { createBackup } from '../src/application/useCases/backup';
import { createDailyIdeas, IDEAS_PER_DAY } from '../src/application/useCases/dailyIdeas';
import { createRecipeBook } from '../src/application/useCases/recipeBook';
import { createScanRecipe } from '../src/application/useCases/scanRecipe';
import { CarnetDatabase, dexieCache, dexieFamilies, dexiePhotos, dexieRecipes } from '../src/infrastructure/CarnetDatabase';
import { emptyDraft } from '../src/domain/Recipe';
import { makeRecipe } from './fixtures';

let db: CarnetDatabase;
let seq = 0;
const setup = () => {
  db = new CarnetDatabase(`test-${++seq}`);
  const deps = { recipes: dexieRecipes(db), families: dexieFamilies(db), photos: dexiePhotos(db), clock: { now: () => new Date('2026-12-18T09:00:00') }, newId: () => `id${++seq}` };
  return { deps, book: createRecipeBook(deps), backup: createBackup(deps) };
};

describe('carnet', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => void (ctx = setup()));

  it('crée les familles par défaut puis range une recette avec sa photo', async () => {
    const families = await ctx.book.families();
    expect(families.map((f) => f.name)).toEqual(['Entrées', 'Plats', 'Desserts', 'Boissons']);
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' });
    const r = await ctx.book.create({ ...emptyDraft('scan'), title: '  Madeleines ', familyId: families[2]?.id ?? null }, { card: photo });
    expect(r.title).toBe('Madeleines');
    expect(r.photoId).not.toBeNull();
    await ctx.book.remove(r.id);
    expect(await ctx.book.count()).toBe(0);
    expect(await db.photos.count()).toBe(0);
  });

  it('garde la photo du plat à côté de celle de la fiche', async () => {
    const blob = (text: string) => new Blob([text], { type: 'image/jpeg' });
    const { id } = await ctx.book.create({ ...emptyDraft('scan'), title: 'Tarte' }, { card: blob('fiche'), cover: blob('plat') });
    const before = await ctx.book.get(id);
    await ctx.book.setCover(id, blob('plat 2'));
    const after = await ctx.book.get(id);
    expect(after?.photoId).toBe(before?.photoId);
    expect(after?.coverPhotoId).not.toBe(before?.coverPhotoId);
    expect(await db.photos.count()).toBe(2);
    await ctx.book.setCover(id, null);
    expect((await ctx.book.get(id))?.coverPhotoId).toBeNull();
    expect(await db.photos.count()).toBe(1);
    await ctx.book.setCover(id, blob('plat 3'));
    await ctx.book.remove(id);
    expect(await db.photos.count()).toBe(0);
  });

  it('ajoute le champ photo du plat aux carnets existants', async () => {
    const name = `ancien-${++seq}`;
    const old = new Dexie(name);
    old.version(1).stores({ recipes: 'id, familyId, title', families: 'id', photos: '', cache: '' });
    const { coverPhotoId: _, ...recipe } = makeRecipe({ id: 'r', title: 'Flan', photoId: 'p' });
    await old.table('recipes').put(recipe);
    old.close();
    expect(await dexieRecipes(new CarnetDatabase(name)).get('r')).toMatchObject({ title: 'Flan', photoId: 'p', coverPhotoId: null });
  });

  it('refuse une recette sans titre', async () => {
    await expect(ctx.book.create(emptyDraft())).rejects.toThrow('titre');
  });

  it('supprimer une famille garde ses recettes', async () => {
    const [entrees] = await ctx.book.families();
    const r = await ctx.book.create({ ...emptyDraft(), title: 'Soupe', familyId: entrees?.id ?? null });
    await ctx.book.removeFamily(entrees?.id ?? '');
    expect((await ctx.book.get(r.id))?.familyId).toBeNull();
  });

  it('reprend les données de l’ancienne version', async () => {
    const legacy = {
      version: 1,
      familles: [{ id: 'f1', nom: 'Dessert' }, { id: 'f2', nom: 'Apéro' }],
      categories: [{ id: 'c1', nom: 'Rapide' }],
      recettes: [
        { id: 'x', titre: 'Tarte', type: 'perso', famille: 'f1', categories: ['c1'], portions: '6', ingredients: '1 pâte\n800 g de mirabelles', etapes: '1. Cuire', notes: '' },
        { id: 'y', titre: 'Gratin', type: 'lien', url: 'https://marmiton.org/x', famille: 'f2' },
      ],
    };
    expect(await ctx.backup.importJson(JSON.stringify(legacy))).toBe(2);
    const all = await ctx.book.search({ query: '', familyId: null, favoritesOnly: false });
    const tarte = all.find((r) => r.title === 'Tarte');
    const families = await ctx.book.families();
    expect(families.find((f) => f.id === tarte?.familyId)?.name).toBe('Desserts');
    expect(families.map((f) => f.name)).toContain('Apéro');
    expect(tarte).toMatchObject({ servings: 6, ingredients: ['1 pâte', '800 g de mirabelles'], steps: ['Cuire'], notes: 'Catégories : Rapide' });
    expect(all.find((r) => r.title === 'Gratin')?.origin).toBe('link');
  });

  it('exporte puis réimporte sans doublon', async () => {
    await ctx.book.create({ ...emptyDraft(), title: 'Crêpes' });
    const json = await ctx.backup.exportJson();
    expect(await ctx.backup.importJson(json)).toBe(0);
    const other = setup();
    expect(await other.backup.importJson(json)).toBe(1);
  });

  it('reprend une sauvegarde d’avant la photo du plat', async () => {
    const { coverPhotoId: _, ...recipe } = makeRecipe({ id: 'r', title: 'Flan' });
    await ctx.backup.importJson(JSON.stringify({ app: 'carnet-de-recettes', version: 2, families: [], recipes: [recipe], photos: {} }));
    expect((await ctx.book.get('r'))?.coverPhotoId).toBeNull();
  });
});

describe('idées du jour', () => {
  const keys = Array.from({ length: 300 }, (_, i) => `Livre de cuisine/Recette ${i}`);
  const fakeSource = (): IdeaSource & { calls: number } => ({
    calls: 0,
    async catalogue() { this.calls++; return keys; },
    async describe(list) {
      return list.filter((_, i) => i % 3 !== 0).map((key): Idea => ({ key, title: key.slice(17), family: 'Plats', imageUrl: null, sourceUrl: `https://x/${key}` }));
    },
    async detail() { return { title: 't', ingredients: ['2 œufs'], steps: ['Battre'], notes: '', servings: 4 }; },
  });

  it('donne 10 idées stables dans la journée, gardées en cache', async () => {
    const { deps, book } = setup();
    const source = fakeSource();
    const ideas = createDailyIdeas({ source, cache: dexieCache(db), prefs: { userSeed: () => 'maman', isDone: () => true, markDone: () => undefined, reset: () => undefined, value: () => null, setValue: () => undefined }, clock: deps.clock, book });
    const first = await ideas.today();
    expect(first).toHaveLength(IDEAS_PER_DAY);
    expect(await ideas.today()).toEqual(first);
    expect(source.calls).toBe(1);
    const kept = await ideas.keep(first[0] as Idea);
    expect(kept).toMatchObject({ origin: 'idea', servings: 4, ingredients: ['2 œufs'] });
    expect((await ideas.keptIds()).get((first[0] as Idea).sourceUrl)).toBe(kept.id);
  });
});

describe('scan', () => {
  const ok = (text: string) => ({ recognize: async () => ({ text, doubtful: [] }) });
  const ko = { recognize: () => Promise.reject(new Error('quota')) };

  it('utilise le lecteur choisi, puis les autres s’il échoue', async () => {
    const scan = createScanRecipe([{ id: 'ocrspace', recognizer: ko }, { id: 'gemini', recognizer: null }, { id: 'local', recognizer: ok('Crêpes\n250 g de farine') }]);
    expect(scan.available()).toEqual(['ocrspace', 'local']);
    const result = await scan.read(new Blob(), 'ocrspace');
    expect(result.draft).toMatchObject({ title: 'Crêpes', ingredients: ['250 g de farine'], origin: 'scan' });
  });

  it('garde un brouillon vide si tout échoue', async () => {
    const scan = createScanRecipe([{ id: 'local', recognizer: ko }]);
    expect(await scan.read(new Blob(), 'local')).toMatchObject({ failed: true, draft: { origin: 'scan' } });
  });
});
