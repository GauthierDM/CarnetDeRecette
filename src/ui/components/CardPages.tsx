import { useState } from 'react';
import type { Recipe } from '../../domain/Recipe';
import { useServices } from '../services';
import { usePhotoUrl } from '../usePhotoUrl';
import { PhotoButtons } from './PhotoButtons';

/** Les photos de la fiche d'origine : recto, verso… */
export function CardPages({ recipe, onChange }: { recipe: Recipe; onChange: () => void }) {
  const { book } = useServices();
  const pages = recipe.cardPhotoIds;
  return (
    <>
      {pages.map((id, i) => (
        <CardPage key={id} id={id} label={`Fiche d’origine, page ${i + 1} : ${recipe.title}`}
          onRemove={pages.length > 1 ? () => void book.removeCard(recipe.id, id).then(onChange) : null} />
      ))}
      <fieldset className="cover">
        <legend>{pages.length === 1 ? 'Ajouter le verso' : 'Ajouter une page'}</legend>
        <PhotoButtons onPhoto={(photo) => book.addCard(recipe.id, photo).then(onChange)} />
      </fieldset>
    </>
  );
}

function CardPage({ id, label, onRemove }: { id: string; label: string; onRemove: (() => void) | null }) {
  const url = usePhotoUrl(id);
  const [confirming, setConfirming] = useState(false);
  if (url === null) return null;
  return (
    <figure className="card-page">
      <a href={url} target="_blank" rel="noreferrer" className="original-photo"><img src={url} alt={label} /></a>
      {onRemove !== null && !confirming && <button type="button" className="link" onClick={() => setConfirming(true)}>Retirer cette page</button>}
      {onRemove !== null && confirming && (
        <div className="confirm" role="alert">
          <p>Retirer cette page de la fiche ? C’est définitif.</p>
          <button type="button" className="btn btn--danger" onClick={onRemove}>Oui, retirer</button>
          <button type="button" className="link" onClick={() => setConfirming(false)}>Annuler</button>
        </div>
      )}
    </figure>
  );
}
