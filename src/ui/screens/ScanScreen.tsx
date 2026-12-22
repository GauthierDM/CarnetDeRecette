import { useRef, useState, type ChangeEvent } from 'react';
import type { ReaderId } from '../../application/useCases/scanRecipe';
import { shrinkPhoto } from '../../infrastructure/images';
import { BlobImage } from '../components/BlobImage';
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
  const [pages, setPages] = useState<readonly Blob[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [unreadable, setUnreadable] = useState(false);

  const addPages = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    try {
      const added = await Promise.all([...(input.files ?? [])].map((file) => shrinkPhoto(file)));
      setPages((current) => [...current, ...added]);
      setUnreadable(false);
    } catch {
      setUnreadable(true);
    } finally {
      input.value = '';
    }
  };

  const read = async () => {
    setProgress(0);
    const { draft, doubtful, failed } = await scan.read(pages, reader, setProgress);
    draftStore.set({ draft, cards: pages, doubtful, failed });
    go('/nouvelle');
  };

  return (
    <main className="screen scan">
      <a className="scan__close" href="#/ajouter"><Icon name="close" />Fermer</a>
      <h1>{pages.length === 0 ? 'Photographiez la fiche' : 'Y a-t-il un verso ?'}</h1>
      <div className="viewfinder" aria-live="polite">
        <i /><i /><i /><i />
        {pages.length > 0 && progress === null && (
          <ul className="pages">
            {pages.map((page, i) => (
              <li key={i}>
                <BlobImage blob={page} alt={`Page ${i + 1}`} />
                <button type="button" className="link" onClick={() => setPages(pages.filter((p) => p !== page))}>Retirer</button>
              </li>
            ))}
          </ul>
        )}
        {pages.length === 0 && <p>Cadrez la fiche entre les quatre coins</p>}
        {progress !== null && <p>Lecture de la fiche… {Math.round(progress * 100)} %</p>}
        {progress !== null && <progress max={1} value={progress} />}
      </div>
      {unreadable && <p className="notice notice--error" role="alert">Cette photo n’a pas pu être ouverte. Essayez-en une autre.</p>}
      <p className="scan__tip">{pages.length === 0 ? 'À plat, près d’une fenêtre, sans flash.' : 'Si oui, retournez la fiche et photographiez-la aussi.'}</p>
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
      {pages.length > 0 && (
        <button type="button" className="btn btn--primary btn--wide" onClick={() => void read()} disabled={progress !== null} aria-busy={progress !== null}>
          C’est tout, lire la fiche
        </button>
      )}
      <div className="scan__bar">
        <button type="button" className="link" onClick={() => gallery.current?.click()} disabled={progress !== null}>Choisir une photo</button>
        <button type="button" className="shutter" aria-label={pages.length === 0 ? 'Prendre la photo' : 'Photographier le verso'} onClick={() => camera.current?.click()} disabled={progress !== null}>
          <Icon name="camera" />
        </button>
        <span />
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void addPages(e)} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden onChange={(e) => void addPages(e)} />
    </main>
  );
}
