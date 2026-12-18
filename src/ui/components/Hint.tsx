import { useState, type ReactNode } from 'react';
import { useServices } from '../services';
import { Icon } from './Icon';

/** Astuce affichée une seule fois, la première fois qu'on arrive sur un écran. */
export function Hint({ id, children }: { id: string; children: ReactNode }) {
  const { prefs } = useServices();
  const [visible, setVisible] = useState(() => !prefs.isDone(`hint.${id}`));
  if (!visible) return null;
  const close = () => {
    prefs.markDone(`hint.${id}`);
    setVisible(false);
  };
  return (
    <div className="notice notice--hint" role="note">
      <Icon name="info" />
      <span>{children}</span>
      <button type="button" className="link" onClick={close}>
        Compris
      </button>
    </div>
  );
}
