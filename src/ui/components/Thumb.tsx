import type { Recipe } from '../../domain/Recipe';
import { useAsync, useObjectUrl } from '../hooks';
import { useServices } from '../services';

const TINTS = ['', 'thumb--clay', 'thumb--paper'];

/** Vignette : photo de la fiche, image du site, ou l'initiale sur une teinte. */
export function Thumb({ recipe, className = '' }: { recipe: Pick<Recipe, 'title' | 'photoId' | 'imageUrl'>; className?: string }) {
  const { book } = useServices();
  const [photo] = useAsync(async () => (recipe.photoId === null ? undefined : book.photo(recipe.photoId)), [recipe.photoId]);
  const photoUrl = useObjectUrl(photo.state === 'ready' ? photo.data : null);
  const src = photoUrl ?? recipe.imageUrl;
  const tint = TINTS[recipe.title.length % TINTS.length] ?? '';
  return (
    <span className={`thumb ${tint} ${className}`} data-initial={recipe.title.charAt(0).toUpperCase()} aria-hidden="true">
      {src !== null && <img src={src} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}
