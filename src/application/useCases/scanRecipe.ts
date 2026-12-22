import { emptyDraft, type RecipeDraft } from '../../domain/Recipe';
import { parseRecipeText } from '../../domain/recipeText';
import type { TextRecognizer } from '../ports/TextRecognizer';

export type ReaderId = 'ocrspace' | 'gemini' | 'local';

export interface Reader {
  readonly id: ReaderId;
  readonly recognizer: TextRecognizer | null;
}

export interface ScanResult {
  readonly draft: RecipeDraft;
  readonly doubtful: readonly string[];
  readonly failed: boolean;
}

export type ScanRecipe = ReturnType<typeof createScanRecipe>;

/** Plusieurs lecteurs possibles ; le dernier (sur le téléphone) sert de secours. */
export function createScanRecipe(readers: readonly Reader[]) {
  const available = readers.filter((r) => r.recognizer !== null);
  return {
    available: (): ReaderId[] => available.map((r) => r.id),

    /** Lit la fiche avec le lecteur choisi, puis les suivants s'il échoue. Au pire, on garde les photos seules. */
    async read(pages: readonly Blob[], preferred: ReaderId, onProgress?: (ratio: number) => void): Promise<ScanResult> {
      const order = [...available.filter((r) => r.id === preferred), ...available.filter((r) => r.id !== preferred)];
      for (const reader of order) {
        try {
          const { text, doubtful } = await (reader.recognizer as TextRecognizer).recognize(pages, onProgress);
          return { draft: { ...emptyDraft('scan'), ...parseRecipeText(text) }, doubtful, failed: false };
        } catch {
          // lecteur suivant
        }
      }
      return { draft: emptyDraft('scan'), doubtful: [], failed: true };
    },
  };
}
