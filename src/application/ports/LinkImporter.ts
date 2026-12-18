import type { RecipeDraft } from '../../domain/Recipe';

export interface LinkImporter {
  fromUrl(url: string): Promise<Partial<RecipeDraft>>;
}
