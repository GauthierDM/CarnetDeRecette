import type { BackupStatus } from '../useBackupFile';
import { Icon } from './Icon';

const MESSAGES: Partial<Record<BackupStatus, string>> = {
  ready: 'La copie est prête. Touchez encore une fois pour l’envoyer.',
  shared: 'C’est fait, votre carnet a une copie.',
  downloaded: 'Copie rangée dans les téléchargements. Mettez-la aussi ailleurs que sur ce téléphone : mail, Drive ou ordinateur.',
  failed: 'La copie n’a pas pu être préparée. Réessayez.',
};

export function BackupButton({ status, onSave }: { status: BackupStatus; onSave: () => Promise<void> }) {
  const message = MESSAGES[status];
  return (
    <>
      <button type="button" className="btn" disabled={status === 'busy'} aria-busy={status === 'busy'} onClick={() => void onSave()}>
        <Icon name="share" />{status === 'busy' ? 'Préparation…' : status === 'ready' ? 'Envoyer la copie' : 'Envoyer une copie'}
      </button>
      {message !== undefined && <p role="status">{message}</p>}
    </>
  );
}
