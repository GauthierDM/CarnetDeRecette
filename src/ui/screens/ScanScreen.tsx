import { useRef, useState, type ChangeEvent } from 'react';
import { shrinkPhoto } from '../../infrastructure/images';
import { Icon } from '../components/Icon';
import { draftStore } from '../draftStore';
import { go } from '../hooks';
import { useServices } from '../services';

export function ScanScreen() {
  const { scan } = useServices();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file === undefined) return;
    setProgress(0);
    const photo = await shrinkPhoto(file);
    const { draft, doubtful } = await scan.read(photo, setProgress);
    draftStore.set({ draft, photo, doubtful });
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
      <p className="scan__tip">À plat, près d’une fenêtre, sans flash. La première lecture télécharge le français (une fois).</p>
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
