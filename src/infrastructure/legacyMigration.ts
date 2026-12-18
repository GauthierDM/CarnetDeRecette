import type { Backup } from '../application/useCases/backup';

const LEGACY_KEY = 'carnetRecettes';

/** Reprend une seule fois les recettes de l'ancienne version, restées dans ce navigateur. */
export async function migrateLegacyStorage(backup: Backup, storage: Storage = localStorage): Promise<number> {
  const raw = storage.getItem(LEGACY_KEY);
  if (raw === null) return 0;
  const count = await backup.importJson(raw);
  storage.setItem(`${LEGACY_KEY}.migre`, raw);
  storage.removeItem(LEGACY_KEY);
  return count;
}
