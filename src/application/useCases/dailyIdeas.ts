import { emptyDraft, type Recipe } from '../../domain/Recipe';
import { dailyShuffle } from '../../domain/dailyPick';
import type { Idea, IdeaSource } from '../ports/IdeaSource';
import type { KeyValueCache } from '../ports/KeyValueCache';
import type { Preferences } from '../ports/Preferences';
import type { Clock } from '../ports/System';
import type { RecipeBook } from './recipeBook';

export const IDEAS_PER_DAY = 10;
const CATALOGUE_DAYS = 30;

interface CachedCatalogue {
  readonly fetchedOn: string;
  readonly keys: string[];
}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export type DailyIdeas = ReturnType<typeof createDailyIdeas>;

export function createDailyIdeas(deps: { source: IdeaSource; cache: KeyValueCache; prefs: Preferences; clock: Clock; book: RecipeBook }) {
  const { source, cache, prefs, clock, book } = deps;

  async function catalogue(): Promise<string[]> {
    const cached = await cache.get<CachedCatalogue>('catalogue');
    const age = cached === undefined ? Infinity : (clock.now().getTime() - new Date(cached.fetchedOn).getTime()) / 86_400_000;
    if (cached !== undefined && age < CATALOGUE_DAYS) return cached.keys;
    try {
      const keys = await source.catalogue();
      await cache.set<CachedCatalogue>('catalogue', { fetchedOn: clock.now().toISOString(), keys });
      return keys;
    } catch (error) {
      if (cached !== undefined) return cached.keys;
      throw error;
    }
  }

  return {
    /** Les idées du jour, identiques toute la journée, gardées pour rester lisibles hors ligne. */
    async today(): Promise<Idea[]> {
      const day = localDay(clock.now());
      const cached = await cache.get<Idea[]>(`ideas:${day}`);
      if (cached !== undefined) return cached;
      const shuffled = dailyShuffle(await catalogue(), prefs.userSeed(), day);
      const ideas: Idea[] = [];
      for (let i = 0; ideas.length < IDEAS_PER_DAY && i < shuffled.length; i += 25) {
        ideas.push(...(await source.describe(shuffled.slice(i, i + 25))));
      }
      const picked = ideas.slice(0, IDEAS_PER_DAY);
      await cache.set(`ideas:${day}`, picked);
      return picked;
    },

    detail: (idea: Idea) => source.detail(idea.key),

    async keptIds(): Promise<Map<string, string>> {
      const all = await book.search({ query: '', familyId: null, favoritesOnly: false });
      return new Map(all.filter((r) => r.sourceUrl !== null).map((r) => [r.sourceUrl as string, r.id]));
    },

    /** Range l'idée dans le carnet, dans la famille du même nom. */
    async keep(idea: Idea): Promise<Recipe> {
      const detail = await source.detail(idea.key);
      const family = await book.addFamily(idea.family);
      return book.create({
        ...emptyDraft('idea'),
        title: idea.title,
        familyId: family.id,
        servings: detail.servings,
        ingredients: detail.ingredients,
        steps: detail.steps,
        notes: [detail.notes, 'Recette de Wikilivres (licence CC BY-SA).'].filter(Boolean).join('\n'),
        sourceUrl: idea.sourceUrl,
        imageUrl: idea.imageUrl,
      });
    },
  };
}
