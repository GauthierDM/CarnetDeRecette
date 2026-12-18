import { emptyDraft, type RecipeDraft } from '../../domain/Recipe';
import { parseRecipeText } from '../../domain/recipeText';
import type { TextRecognizer } from '../ports/TextRecognizer';

export interface ScanResult {
  readonly draft: RecipeDraft;
  readonly doubtful: readonly string[];
}

export function createScanRecipe(recognizer: TextRecognizer) {
  return {
    /** Lit la fiche. Si la lecture échoue, on garde au moins la photo. */
    async read(photo: Blob, onProgress?: (ratio: number) => void): Promise<ScanResult> {
      try {
        const { text, doubtful } = await recognizer.recognize(photo, onProgress);
        const parsed = parseRecipeText(text);
        return { draft: { ...emptyDraft('scan'), ...parsed }, doubtful };
      } catch {
        return { draft: emptyDraft('scan'), doubtful: [] };
      }
    },
  };
}
