import type { LinkImporter } from '../application/ports/LinkImporter';
import type { RecipeDraft } from '../domain/Recipe';
import { splitLines } from '../domain/text';

type Json = Record<string, unknown>;

const minutes = (iso: unknown): number | null => {
  const m = typeof iso === 'string' ? /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso) : null;
  const total = m === null ? 0 : Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
  return total > 0 ? total : null;
};

const isRecipe = (it: unknown): it is Json => {
  const type = (it as Json | null)?.['@type'];
  return type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'));
};

function findRecipe(ld: unknown): Json | null {
  for (const block of Array.isArray(ld) ? ld : [ld]) {
    try {
      const parsed: unknown = typeof block === 'string' ? JSON.parse(block) : block;
      const items = Array.isArray(parsed) ? parsed : ((parsed as Json)['@graph'] as unknown[] | undefined) ?? [parsed];
      const found = items.find(isRecipe);
      if (found !== undefined) return found;
    } catch {
      // bloc JSON-LD illisible : on passe au suivant
    }
  }
  return null;
}

function steps(instructions: unknown): string[] {
  if (typeof instructions === 'string') return splitLines(instructions);
  if (!Array.isArray(instructions)) return [];
  return instructions.flatMap((s: unknown): string[] => {
    if (typeof s === 'string') return [s.trim()];
    const step = s as Json;
    if (Array.isArray(step['itemListElement'])) return steps(step['itemListElement']);
    return typeof step['text'] === 'string' ? [step['text'].trim()] : [];
  });
}

function image(value: unknown): string | null {
  const first: unknown = Array.isArray(value) ? value[0] : value;
  if (typeof first === 'string') return first;
  const url = (first as Json | null)?.['url'];
  return typeof url === 'string' ? url : null;
}

/** Marmiton, 750g… publient la recette en JSON-LD ; Microlink (gratuit, 50 liens par jour) va la chercher. */
export const microlinkImporter: LinkImporter = {
  async fromUrl(url) {
    const api = new URL('https://api.microlink.io');
    api.searchParams.set('url', url);
    api.searchParams.set('data.ld.selector', 'script[type="application/ld+json"]');
    api.searchParams.set('data.ld.all', 'true');
    const response = await fetch(api);
    if (!response.ok) throw new Error(`Le site ne répond pas (${response.status}).`);
    const result = (await response.json()) as { status: string; data?: { title?: string; image?: { url?: string }; ld?: unknown } };
    if (result.status !== 'success' || result.data === undefined) throw new Error('Recette introuvable sur cette page.');
    const recipe = findRecipe(result.data.ld);
    const draft: Partial<RecipeDraft> = {
      title: (typeof recipe?.['name'] === 'string' ? recipe['name'] : result.data.title) ?? '',
      sourceUrl: url,
      imageUrl: image(recipe?.['image']) ?? result.data.image?.url ?? null,
      origin: 'link',
    };
    if (recipe === null) return draft;
    const servings = /\d+/.exec(String(recipe['recipeYield'] ?? ''));
    return {
      ...draft,
      servings: servings === null ? null : Number(servings[0]),
      prepMinutes: minutes(recipe['prepTime']),
      cookMinutes: minutes(recipe['cookTime']),
      ingredients: Array.isArray(recipe['recipeIngredient']) ? recipe['recipeIngredient'].map(String) : [],
      steps: steps(recipe['recipeInstructions']),
    };
  },
};
