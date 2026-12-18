import type { Idea, IdeaDetail, IdeaSource } from '../application/ports/IdeaSource';

const API = 'https://fr.wikibooks.org/w/api.php';
const PREFIX = 'Livre de cuisine/';
const RECIPE_CATEGORY = /^Catégorie:Recettes de cuisine à base/;

interface Page {
  title: string;
  missing?: boolean;
  categories?: { title: string }[];
  thumbnail?: { source: string };
}

async function call<T>(params: Record<string, string>): Promise<T> {
  const url = new URL(API);
  for (const [k, v] of Object.entries({ ...params, format: 'json', formatversion: '2', origin: '*' })) url.searchParams.set(k, v);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Wikilivres ne répond pas (${response.status})`);
  return (await response.json()) as T;
}

function familyOf(categories: readonly string[]): Idea['family'] {
  const has = (re: RegExp) => categories.some((c) => re.test(c));
  if (has(/Desserts|Pâtisseries|Gâteaux|Confitures|Biscuits|Crèmes|Tartes sucrées/)) return 'Desserts';
  if (has(/Boissons|Cocktails/)) return 'Boissons';
  if (has(/Entrées|Soupes|Salades|Apéritifs/)) return 'Entrées';
  return 'Plats';
}

const pageUrl = (title: string) => `https://fr.wikibooks.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

/** Lit les listes qui suivent un intertitre (« Ingrédients », « Préparation »…) dans le HTML d'une page. */
function sectionItems(doc: Document, heading: RegExp): string[] {
  const root = doc.querySelector('.mw-parser-output') ?? doc.body;
  const blocks = [...root.children];
  const isHeading = (el: Element) => /^H[2-3]$/.test(el.tagName) || el.classList.contains('mw-heading');
  const start = blocks.findIndex((el) => isHeading(el) && heading.test(el.textContent ?? ''));
  if (start < 0) return [];
  const items: string[] = [];
  for (const el of blocks.slice(start + 1)) {
    if (isHeading(el)) break;
    el.querySelectorAll('li').forEach((li) => items.push((li.textContent ?? '').replace(/\s+/g, ' ').trim()));
    if (el.tagName === 'P' && (el.textContent ?? '').trim() !== '') items.push((el.textContent ?? '').trim());
  }
  return items.filter(Boolean);
}

export const wikibooksIdeaSource: IdeaSource = {
  async catalogue() {
    const keys: string[] = [];
    let from: string | undefined;
    do {
      const data = await call<{ query: { allpages: { title: string }[] }; continue?: { apcontinue: string } }>({
        action: 'query', list: 'allpages', apprefix: PREFIX, aplimit: 'max', ...(from === undefined ? {} : { apcontinue: from }),
      });
      keys.push(...data.query.allpages.map((p) => p.title));
      from = data.continue?.apcontinue;
    } while (from !== undefined);
    return keys;
  },

  async describe(keys) {
    if (keys.length === 0) return [];
    const data = await call<{ query: { pages: Page[] } }>({
      action: 'query', titles: keys.join('|'), prop: 'categories|pageimages', cllimit: 'max', piprop: 'thumbnail', pithumbsize: '500',
    });
    const byTitle = new Map(data.query.pages.map((p) => [p.title, p]));
    return keys.flatMap((key) => {
      const page = byTitle.get(key);
      const categories = (page?.categories ?? []).map((c) => c.title);
      if (page === undefined || page.missing === true || !categories.some((c) => RECIPE_CATEGORY.test(c))) return [];
      return [{
        key,
        title: key.slice(PREFIX.length).split('/').pop() ?? key,
        family: familyOf(categories),
        imageUrl: page.thumbnail?.source ?? null,
        sourceUrl: pageUrl(key),
      }];
    });
  },

  async detail(key): Promise<IdeaDetail> {
    const data = await call<{ parse: { text: string } }>({ action: 'parse', page: key, prop: 'text', disableeditsection: '1' });
    const doc = new DOMParser().parseFromString(data.parse.text, 'text/html');
    const ingredients = sectionItems(doc, /ingr[ée]dients/i);
    const servingsMatch = /pour\s+(\d+)\s+personnes?/i.exec(doc.body.textContent ?? '');
    return {
      title: key.slice(PREFIX.length),
      ingredients,
      steps: sectionItems(doc, /pr[ée]paration|r[ée]alisation|[ée]tapes|recette/i),
      notes: sectionItems(doc, /notes|conseils|variantes/i).join('\n'),
      servings: servingsMatch?.[1] === undefined ? null : Number(servingsMatch[1]),
    };
  },
};
