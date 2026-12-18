import type { ParsedRecipe } from '../../domain/recipeText';

export interface Idea {
  readonly key: string;
  readonly title: string;
  readonly family: 'Entrées' | 'Plats' | 'Desserts' | 'Boissons';
  readonly imageUrl: string | null;
  readonly sourceUrl: string;
}

export interface IdeaDetail extends ParsedRecipe {
  readonly servings: number | null;
}

/** Catalogue de recettes externe (Wikilivres). */
export interface IdeaSource {
  /** Toutes les clés candidates, sans détail. */
  catalogue(): Promise<string[]>;
  /** Résumé de quelques clés ; celles qui ne sont pas des recettes sont écartées. */
  describe(keys: readonly string[]): Promise<Idea[]>;
  detail(key: string): Promise<IdeaDetail>;
}
