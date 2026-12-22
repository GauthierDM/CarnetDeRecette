import { useRef, useState, type ChangeEvent } from 'react';
import { shrinkPhoto } from '../../infrastructure/images';
import { Icon } from './Icon';

interface CoverPickerProps {
  readonly url: string | null;
  readonly onChange: (cover: Blob | null) => void | Promise<void>;
}

/** Photo du plat : la prendre, la choisir dans la galerie, la remplacer ou la retirer. */
export function CoverPicker({ url, onChange }: CoverPickerProps) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file === undefined) return;
    setBusy(true);
    setFailed(false);
    try {
      await onChange(await shrinkPhoto(file, 1400));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      input.value = ''; // sinon, rechoisir la même photo ne déclenche rien
    }
  };

  return (
    <fieldset className="cover" disabled={busy} aria-busy={busy}>
      <legend>{url === null ? 'Ajouter une photo du plat' : 'Photo du plat'}</legend>
      {url !== null && <img className="recipe__image" src={url} alt="Photo du plat" />}
      <div className="cover__actions">
        <button type="button" className="btn" onClick={() => camera.current?.click()}><Icon name="camera" />Photographier</button>
        <button type="button" className="btn" onClick={() => gallery.current?.click()}><Icon name="image" />Mes photos</button>
      </div>
      {url !== null && <button type="button" className="link" onClick={() => void onChange(null)}>Retirer la photo du plat</button>}
      {failed && <p className="notice notice--error" role="alert">Cette photo n’a pas pu être ajoutée. Essayez-en une autre.</p>}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e)} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => void onFile(e)} />
    </fieldset>
  );
}
