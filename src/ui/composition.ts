import { createBackup } from '../application/useCases/backup';
import { createBackupReminder } from '../application/useCases/backupReminder';
import { createDailyIdeas } from '../application/useCases/dailyIdeas';
import { createRecipeBook } from '../application/useCases/recipeBook';
import { createScanRecipe } from '../application/useCases/scanRecipe';
import { CarnetDatabase, dexieCache, dexieFamilies, dexiePhotos, dexieRecipes } from '../infrastructure/CarnetDatabase';
import { localPreferences } from '../infrastructure/LocalPreferences';
import { microlinkImporter } from '../infrastructure/MicrolinkImporter';
import { geminiRecognizer } from '../infrastructure/GeminiRecognizer';
import { ocrSpaceRecognizer } from '../infrastructure/OcrSpaceRecognizer';
import { tesseractRecognizer } from '../infrastructure/TesseractRecognizer';
import { wikibooksIdeaSource } from '../infrastructure/WikibooksIdeaSource';

/** Seul endroit qui connaît les adaptateurs : l'interface ne voit que les cas d'usage. */
export function createApp() {
  const db = new CarnetDatabase();
  const clock = { now: () => new Date() };
  const newId = () => crypto.randomUUID();
  const repos = { recipes: dexieRecipes(db), families: dexieFamilies(db), photos: dexiePhotos(db), clock, newId };
  const prefs = localPreferences();
  const book = createRecipeBook(repos);
  const env = import.meta.env;
  return {
    book,
    prefs,
    backup: createBackup(repos),
    backupReminder: createBackupReminder({ recipes: repos.recipes, prefs, clock }),
    ideas: createDailyIdeas({ source: wikibooksIdeaSource, cache: dexieCache(db), prefs, clock, book }),
    scan: createScanRecipe([
      { id: 'ocrspace', recognizer: env.VITE_OCR_SPACE_KEY ? ocrSpaceRecognizer(env.VITE_OCR_SPACE_KEY) : null },
      { id: 'gemini', recognizer: env.VITE_GEMINI_KEY ? geminiRecognizer(env.VITE_GEMINI_KEY, env.VITE_GEMINI_MODEL || 'gemini-flash-lite-latest') : null },
      { id: 'local', recognizer: tesseractRecognizer },
    ]),
    links: microlinkImporter,
  };
}

export type AppServices = ReturnType<typeof createApp>;
