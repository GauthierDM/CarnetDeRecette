import { useState } from 'react';
import { useAsync } from '../hooks';
import { useServices } from '../services';
import { useBackupFile } from '../useBackupFile';
import { BackupButton } from './BackupButton';

/** Une fois par mois : les recettes n'existent que sur ce téléphone, on propose d'en garder une copie. */
export function BackupReminder() {
  const { backupReminder } = useServices();
  const [due] = useAsync(() => backupReminder.isDue(), []);
  const [closed, setClosed] = useState(false);
  const { status, save } = useBackupFile();
  if (due.state !== 'ready' || !due.data || closed) return null;
  const saved = status === 'shared' || status === 'downloaded';

  return (
    <section className="panel" aria-label="Sauvegarde">
      <h2>Gardez une copie de vos recettes</h2>
      {!saved && <p>Elles ne sont que sur ce téléphone. Envoyez-vous une copie par mail ou sur Drive.</p>}
      <div className="button-row">
        <BackupButton status={status} onSave={save} />
        <button type="button" className="link" onClick={() => { if (!saved) backupReminder.snooze(); setClosed(true); }}>{saved ? 'Fermer' : 'Plus tard'}</button>
      </div>
    </section>
  );
}
