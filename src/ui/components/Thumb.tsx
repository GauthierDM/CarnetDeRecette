import type { Recipe } from '../../domain/Recipe';
import { usePhotoUrl } from '../usePhotoUrl';

const TINTS = ['', 'thumb--clay', 'thumb--paper'];

/** Vignette : photo du plat, sinon de la fiche, sinon image du site, sinon l'initiale sur une teinte. */
export function Thumb({ recipe, className = '' }: { recipe: Pick<Recipe, 'title' | 'cardPhotoIds' | 'coverPhotoId' | 'imageUrl'>; className?: string }) {
  const src = usePhotoUrl(recipe.coverPhotoId ?? recipe.cardPhotoIds[0] ?? null) ?? recipe.imageUrl;
  const tint = TINTS[recipe.title.length % TINTS.length] ?? '';
  return (
    <span className={`thumb ${tint} ${className}`} data-initial={recipe.title.charAt(0).toUpperCase()} aria-hidden="true">
      {src !== null && <img src={src} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}
    </span>
  );
}
