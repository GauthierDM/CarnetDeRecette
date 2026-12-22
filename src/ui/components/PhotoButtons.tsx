import { useRef, useState, type ChangeEvent } from 'react';
import { shrinkPhoto } from '../../infrastructure/images';
import { Icon } from './Icon';

/** « Photographier » ou « Mes photos » : donne la photo déjà réduite. */
export function PhotoButtons({ onPhoto, maxSide }: { onPhoto: (photo: Blob) => void | Promise<void>; maxSide?: number }) {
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
      await onPhoto(await shrinkPhoto(file, maxSide));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
      input.value = ''; // sinon, rechoisir la même photo ne déclenche rien
    }
  };

  return (
    <>
      <div className="photo-buttons" aria-busy={busy}>
        <button type="button" className="btn" disabled={busy} onClick={() => camera.current?.click()}><Icon name="camera" />Photographier</button>
        <button type="button" className="btn" disabled={busy} onClick={() => gallery.current?.click()}><Icon name="image" />Mes photos</button>
      </div>
      {failed && <p className="notice notice--error" role="alert">Cette photo n’a pas pu être ajoutée. Essayez-en une autre.</p>}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e)} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => void onFile(e)} />
    </>
  );
}
