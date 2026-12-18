import { promptInstall } from './installPrompt';
import { useInstallMode } from './useInstall';

/** Explique comment mettre l'icône sur l'écran d'accueil, selon le téléphone. */
export function InstallCard() {
  const mode = useInstallMode();
  if (mode === 'installed') return null;
  return (
    <section className="panel" aria-label="Installer l’application">
      <h3>Mettre le carnet sur l’écran d’accueil</h3>
      {mode === 'prompt' && (
        <button type="button" className="btn btn--primary btn--wide" onClick={() => void promptInstall()}>
          Installer
        </button>
      )}
      {mode === 'ios' && (
        <ol className="plain-steps">
          <li>Touchez <strong>Partager</strong> (le carré avec une flèche) en bas de Safari.</li>
          <li>Choisissez <strong>Sur l’écran d’accueil</strong>, puis <strong>Ajouter</strong>.</li>
        </ol>
      )}
      {mode === 'manual' && (
        <p>Dans le menu du navigateur (⋮), choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</p>
      )}
    </section>
  );
}
