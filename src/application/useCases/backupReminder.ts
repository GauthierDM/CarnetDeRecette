import { addDays } from '../../domain/days';
import type { Preferences } from '../ports/Preferences';
import type { RecipeRepository } from '../ports/RecipeRepository';
import type { Clock } from '../ports/System';

const EVERY_DAYS = 30;
const FIRST_AFTER_DAYS = 7;
const SNOOZE_DAYS = 7;
const LAST = 'backup.last';
const SNOOZED_UNTIL = 'backup.snoozedUntil';

export type BackupReminder = ReturnType<typeof createBackupReminder>;

export function createBackupReminder({ recipes, prefs, clock }: { recipes: RecipeRepository; prefs: Preferences; clock: Clock }) {
  const lastSaved = () => {
    const last = prefs.value(LAST);
    return last === null ? null : new Date(last);
  };
  return {
    lastSaved,

    /** Une fois par mois, et seulement si le carnet a changé depuis la dernière copie. */
    async isDue(): Promise<boolean> {
      const now = clock.now();
      const snoozed = prefs.value(SNOOZED_UNTIL);
      if (snoozed !== null && now < new Date(snoozed)) return false;
      const list = await recipes.all();
      const last = lastSaved();
      if (last === null) return list.some((r) => addDays(new Date(r.createdAt), FIRST_AFTER_DAYS) <= now);
      return addDays(last, EVERY_DAYS) <= now && list.some((r) => new Date(r.updatedAt) > last);
    },

    markSaved: () => prefs.setValue(LAST, clock.now().toISOString()),
    snooze: () => prefs.setValue(SNOOZED_UNTIL, addDays(clock.now(), SNOOZE_DAYS).toISOString()),
  };
}
