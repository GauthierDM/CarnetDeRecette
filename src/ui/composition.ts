import { createBackup } from '../application/useCases/backup';
import { createDailyIdeas } from '../application/useCases/dailyIdeas';
import { createRecipeBook } from '../application/useCases/recipeBook';
import { createScanRecipe } from '../application/useCases/scanRecipe';
import { CarnetDatabase, dexieCache, dexieFamilies, dexiePhotos, dexieRecipes } from '../infrastructure/CarnetDatabase';
import { localPreferences } from '../infrastructure/LocalPreferences';
import { microlinkImporter } from '../infrastructure/MicrolinkImporter';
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
  return {
    book,
    prefs,
    backup: createBackup(repos),
    ideas: createDailyIdeas({ source: wikibooksIdeaSource, cache: dexieCache(db), prefs, clock, book }),
    scan: createScanRecipe(tesseractRecognizer),
    links: microlinkImporter,
  };
}

export type AppServices = ReturnType<typeof createApp>;
