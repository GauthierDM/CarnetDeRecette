import '@fontsource/vollkorn/600.css';
import '@fontsource/hanken-grotesk/400.css';
import '@fontsource/hanken-grotesk/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { migrateLegacyStorage } from './infrastructure/legacyMigration';
import { App } from './ui/App';
import { createApp } from './ui/composition';
import { captureInstallPrompt } from './ui/install/installPrompt';
import { ServicesProvider } from './ui/services';
import './ui/styles.css';

registerSW({ immediate: true });
captureInstallPrompt();
// Demande au navigateur de ne pas effacer le carnet quand le téléphone manque de place.
void navigator.storage?.persist?.();

const services = createApp();
const root = document.getElementById('root');
if (root === null) throw new Error('#root introuvable');

// Les recettes de l'ancienne version, si elles sont dans ce navigateur, passent dans le nouveau carnet.
void migrateLegacyStorage(services.backup).finally(() =>
  createRoot(root).render(
    <StrictMode>
      <ServicesProvider value={services}>
        <App />
      </ServicesProvider>
    </StrictMode>,
  ),
);
