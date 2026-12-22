import { PhotoButtons } from './PhotoButtons';

interface CoverPickerProps {
  readonly url: string | null;
  readonly onChange: (cover: Blob | null) => void | Promise<void>;
}

/** Photo du plat : l'ajouter, la remplacer ou la retirer. */
export const CoverPicker = ({ url, onChange }: CoverPickerProps) => (
  <fieldset className="cover">
    <legend>{url === null ? 'Ajouter une photo du plat' : 'Photo du plat'}</legend>
    {url !== null && <img className="recipe__image" src={url} alt="Photo du plat" />}
    <PhotoButtons onPhoto={onChange} maxSide={1400} />
    {url !== null && <button type="button" className="link" onClick={() => void onChange(null)}>Retirer la photo du plat</button>}
  </fieldset>
);
