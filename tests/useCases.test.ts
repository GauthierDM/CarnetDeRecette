import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Idea, IdeaSource } from '../src/application/ports/IdeaSource';
import type { Preferences } from '../src/application/ports/Preferences';
import { createBackup } from '../src/application/useCases/backup';
import { createBackupReminder } from '../src/application/useCases/backupReminder';
import { createDailyIdeas, IDEAS_PER_DAY } from '../src/application/useCases/dailyIdeas';
import { createRecipeBook } from '../src/application/useCases/recipeBook';
import { createScanRecipe } from '../src/application/useCases/scanRecipe';
import { CarnetDatabase, dexieCache, dexieFamilies, dexiePhotos, dexieRecipes } from '../src/infrastructure/CarnetDatabase';
import { emptyDraft } from '../src/domain/Recipe';
import { makeRecipe } from './fixtures';

const prefs: Preferences = { userSeed: () => 'maman', isDone: () => true, markDone: () => undefined, reset: () => undefined, value: () => null, setValue: () => undefined };
let db: CarnetDatabase;
let seq = 0;
const setup = () => {
  db = new CarnetDatabase(`test-${++seq}`);
  const deps = { recipes: dexieRecipes(db), families: dexieFamilies(db), photos: dexiePhotos(db), clock: { now: () => new Date('2026-12-18T09:00:00') }, newId: () => `id${++seq}` };
  return { deps, book: createRecipeBook(deps), backup: createBackup(deps) };
};

const { cardPhotoIds: _c, coverPhotoId: _p, cookings: _k, ...common } = makeRecipe({ id: 'r', title: 'Flan' });
const oldRecipe = { ...common, photoId: 'p' };
const upgraded = { ...common, cardPhotoIds: ['p'], coverPhotoId: null, cookings: [] };

describe('carnet', () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => void (ctx = setup()));

  it('crée les familles par défaut puis range une recette avec sa photo', async () => {
    const families = await ctx.book.families();
    expect(families.map((f) => f.name)).toEqual(['Entrées', 'Plats', 'Desserts', 'Boissons']);
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' });
    const r = await ctx.book.create({ ...emptyDraft('scan'), title: '  Madeleines ', familyId: families[2]?.id ?? null }, { cards: [photo] });
    expect(r.title).toBe('Madeleines');
    expect(r.cardPhotoIds).toHaveLength(1);
    await ctx.book.remove(r.id);
    expect(await ctx.book.count()).toBe(0);
    expect(await db.photos.count()).toBe(0);
  });

  it('garde la photo du plat à côté de celle de la fiche', async () => {
    const blob = (text: string) => new Blob([text], { type: 'image/jpeg' });
    const { id } = await ctx.book.create({ ...emptyDraft('scan'), title: 'Tarte' }, { cards: [blob('fiche')], cover: blob('plat') });
    const before = await ctx.book.get(id);
    await ctx.book.setCover(id, blob('plat 2'));
    const after = await ctx.book.get(id);
    expect(after?.cardPhotoIds).toEqual(before?.cardPhotoIds);
    expect(after?.coverPhotoId).not.toBe(before?.coverPhotoId);
    expect(await db.photos.count()).toBe(2);
    await ctx.book.setCover(id, null);
    expect((await ctx.book.get(id))?.coverPhotoId).toBeNull();
    expect(await db.photos.count()).toBe(1);
    await ctx.book.setCover(id, blob('plat 3'));
    await ctx.book.remove(id);
    expect(await db.photos.count()).toBe(0);
  });

  it.each([1, 2])('met à niveau un carnet de la version %i', async (version) => {
    const name = `ancien-${++seq}`;
    const old = new Dexie(name);
    old.version(version).stores({ recipes: 'id, familyId, title', families: 'id', photos: '', cache: '' });
    await old.table('recipes').put(oldRecipe);
    old.close();
    expect(await dexieRecipes(new CarnetDatabase(name)).get('r')).toEqual(upgraded);
  });

  it('ajoute puis retire le verso d’une fiche', async () => {
    const { id } = await ctx.book.create({ ...emptyDraft('scan'), title: 'Tarte' }, { cards: [new Blob(['recto'])] });
    await ctx.book.addCard(id, new Blob(['verso']));
    const [recto = '', verso = ''] = (await ctx.book.get(id))?.cardPhotoIds ?? [];
    expect(await db.photos.count()).toBe(2);
    await ctx.book.removeCard(id, verso);
    expect((await ctx.book.get(id))?.cardPhotoIds).toEqual([recto]);
    expect(await db.photos.count()).toBe(1);
  });

  it('note les fois où la recette a été faite, la dernière en premier', async () => {
    const { id } = await ctx.book.create({ ...emptyDraft(), title: 'Tarte' });
    await ctx.book.addCooking(id, '');
    await ctx.book.addCooking(id, ' moins de sucre ');
    expect((await ctx.book.get(id))?.cookings).toEqual([{ day: '2026-12-18', note: 'moins de sucre' }, { day: '2026-12-18', note: '' }]);
    await ctx.book.removeCooking(id, { day: '2026-12-18', note: 'moins de sucre' });
    expect((await ctx.book.get(id))?.cookings).toHaveLength(1);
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
    await ctx.backup.importJson(JSON.stringify({ app: 'carnet-de-recettes', version: 2, families: [], recipes: [oldRecipe], photos: { p: 'data:image/jpeg;base64,YQ==' } }));
    expect(await ctx.book.get('r')).toEqual(upgraded);
    expect(await db.photos.count()).toBe(1);
  });
});

describe('rappel de sauvegarde', () => {
  it('revient chaque mois, si le carnet a changé', async () => {
    const { deps } = setup();
    let today = new Date('2026-12-18T09:00:00');
    const values = new Map<string, string>();
    const reminder = createBackupReminder({ recipes: deps.recipes, prefs: { ...prefs, value: (k) => values.get(k) ?? null, setValue: (k, v) => void values.set(k, v) }, clock: { now: () => today } });
    const on = (day: string) => { today = new Date(`${day}T09:00:00`); return reminder.isDue(); };
    expect(await on('2026-12-18')).toBe(false);
    await deps.recipes.save(makeRecipe({ id: 'r', createdAt: '2026-12-18T08:00:00Z', updatedAt: '2026-12-18T08:00:00Z' }));
    expect(await on('2026-12-20')).toBe(false);
    expect(await on('2026-12-26')).toBe(true);
    reminder.snooze();
    expect(await on('2026-12-28')).toBe(false);
    expect(await on('2027-01-03')).toBe(true);
    reminder.markSaved();
    expect(await on('2027-03-01')).toBe(false);
    await deps.recipes.save(makeRecipe({ id: 'r', updatedAt: '2027-01-10T08:00:00Z' }));
    expect(await on('2027-01-20')).toBe(false);
    expect(await on('2027-02-03')).toBe(true);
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
    const ideas = createDailyIdeas({ source, cache: dexieCache(db), prefs, clock: deps.clock, book });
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
    const result = await scan.read([new Blob()], 'ocrspace');
    expect(result.draft).toMatchObject({ title: 'Crêpes', ingredients: ['250 g de farine'], origin: 'scan' });
  });

  it('garde un brouillon vide si tout échoue', async () => {
    const scan = createScanRecipe([{ id: 'local', recognizer: ko }]);
    expect(await scan.read([new Blob()], 'local')).toMatchObject({ failed: true, draft: { origin: 'scan' } });
  });
});
