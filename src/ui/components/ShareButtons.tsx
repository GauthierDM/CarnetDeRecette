import { useState } from 'react';
import type { Recipe } from '../../domain/Recipe';
import { toShareText } from '../../domain/shareText';
import { share } from '../../infrastructure/share';
import { useServices } from '../services';
import { Icon } from './Icon';

/** Envoie la recette avec la photo du plat, ou à défaut celles de la fiche. */
export function ShareButtons({ recipe }: { recipe: Recipe }) {
  const { book } = useServices();
  const [message, setMessage] = useState<string | null>(null);

  const send = async () => {
    const text = toShareText(recipe);
    const ids = recipe.coverPhotoId === null ? recipe.cardPhotoIds : [recipe.coverPhotoId];
    const blobs = (await Promise.all(ids.map((id) => book.photo(id)))).filter((b) => b !== undefined);
    const files = blobs.map((b, i) => new File([b], `recette-${i + 1}.jpg`, { type: 'image/jpeg' }));
    let result = await share(files.length === 0 ? { title: recipe.title, text } : { title: recipe.title, text, files });
    if (result === 'unsupported' && files.length > 0) result = await share({ title: recipe.title, text });
    if (result === 'shared' || result === 'cancelled') return setMessage(null);
    const copied = await navigator.clipboard.writeText(text).then(() => true, () => false);
    setMessage(copied ? 'Recette copiée : collez-la dans un message.' : 'Le partage n’a pas marché. Réessayez.');
  };

  return (
    <>
      <button type="button" className="btn" onClick={() => void send()}><Icon name="share" />Partager</button>
      <button type="button" className="btn" onClick={() => window.print()}><Icon name="print" />Imprimer</button>
      {message !== null && <p className="notice" role="status">{message}</p>}
    </>
  );
}
