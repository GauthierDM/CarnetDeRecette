import { useState } from 'react';
import { toDay } from '../domain/days';
import { download, share } from '../infrastructure/share';
import { useServices } from './services';

export type BackupStatus = 'idle' | 'busy' | 'ready' | 'shared' | 'downloaded' | 'failed';

/**
 * Prépare la sauvegarde puis ouvre le menu de partage.
 * Un gros carnet met du temps à se préparer et le navigateur refuse alors le partage (le toucher est trop ancien) :
 * le fichier reste prêt, et un second toucher l'envoie.
 */
export function useBackupFile() {
  const { backup, backupReminder } = useServices();
  const [status, setStatus] = useState<BackupStatus>('idle');
  const [prepared, setPrepared] = useState<File | null>(null);

  const done = (how: 'shared' | 'downloaded') => {
    backupReminder.markSaved();
    setPrepared(null);
    setStatus(how);
  };

  const save = async () => {
    setStatus('busy');
    try {
      // En .txt : Chrome refuse de partager un .json.
      const file = prepared ?? new File([await backup.exportJson()], `carnet-de-recettes-${toDay(new Date())}.txt`, { type: 'text/plain' });
      const result = await share({ files: [file] });
      if (result === 'shared') return done('shared');
      if (result === 'cancelled') return setStatus('idle');
      if (result === 'blocked' && prepared === null) {
        setPrepared(file);
        return setStatus('ready');
      }
      download(file);
      done('downloaded');
    } catch {
      setStatus('failed');
    }
  };

  return { status, save };
}
