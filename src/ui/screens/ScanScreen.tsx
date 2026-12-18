import { useRef, useState, type ChangeEvent } from 'react';
import type { ReaderId } from '../../application/useCases/scanRecipe';
import { shrinkPhoto } from '../../infrastructure/images';
import { Icon } from '../components/Icon';
import { draftStore } from '../draftStore';
import { go } from '../hooks';
import { useServices } from '../services';

const READERS: Record<ReaderId, { label: string; hint: string }> = {
  ocrspace: { label: 'En ligne', hint: 'conseillé' },
  gemini: { label: 'Gemini', hint: 'le plus précis' },
  local: { label: 'Téléphone', hint: 'sans internet' },
};

export function ScanScreen() {
  const { scan, prefs } = useServices();
  const readers = scan.available();
  const saved = prefs.value('reader') as ReaderId | null;
  const [reader, setReader] = useState<ReaderId>(saved !== null && readers.includes(saved) ? saved : (readers[0] ?? 'local'));
  const choose = (id: ReaderId) => {
    prefs.setValue('reader', id);
    setReader(id);
  };
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file === undefined) return;
    setProgress(0);
    const photo = await shrinkPhoto(file);
    const { draft, doubtful, failed } = await scan.read(photo, reader, setProgress);
    draftStore.set({ draft, photo, doubtful, failed });
    go('/nouvelle');
  };

  return (
    <main className="screen scan">
      <a className="scan__close" href="#/ajouter"><Icon name="close" />Fermer</a>
      <h1>Photographiez la fiche</h1>
      <div className="viewfinder" aria-live="polite">
        <i /><i /><i /><i />
        <p>{progress === null ? 'Cadrez la fiche entre les quatre coins' : `Lecture de la fiche… ${Math.round(progress * 100)} %`}</p>
        {progress !== null && <progress max={1} value={progress} />}
      </div>
      <p className="scan__tip">À plat, près d’une fenêtre, sans flash.</p>
      {readers.length > 1 && (
        <fieldset className="readers">
          <legend>Lire l’écriture avec</legend>
          <div className="seg seg--dark">
            {readers.map((id) => (
              <button key={id} type="button" aria-pressed={reader === id} onClick={() => choose(id)} disabled={progress !== null}>
                {READERS[id].label}
                <small>{READERS[id].hint}</small>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="scan__bar">
        <button type="button" className="link" onClick={() => gallery.current?.click()} disabled={progress !== null}>Choisir une photo</button>
        <button type="button" className="shutter" aria-label="Prendre la photo" onClick={() => camera.current?.click()} disabled={progress !== null}>
          <Icon name="camera" />
        </button>
        <span />
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onPhoto(e)} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => void onPhoto(e)} />
    </main>
  );
}
