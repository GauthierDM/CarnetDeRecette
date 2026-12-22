import { useState } from 'react';
import type { Recipe } from '../../domain/Recipe';
import { formatDay } from '../../domain/days';
import { formatMinutes } from '../../domain/Recipe';
import { scaleIngredient } from '../../domain/quantities';
import { CardPages } from '../components/CardPages';
import { CookingLog } from '../components/CookingLog';
import { CoverPicker } from '../components/CoverPicker';
import { Icon } from '../components/Icon';
import { ShareButtons } from '../components/ShareButtons';
import { Stepper } from '../components/Stepper';
import { go, useAsync, useWakeLock } from '../hooks';
import { useServices } from '../services';
import { usePhotoUrl } from '../usePhotoUrl';

const ORIGIN: Record<Recipe['origin'], string> = {
  manual: 'Écrite à la main dans l’appli',
  scan: 'Fiche photographiée',
  link: 'Importée depuis un site',
  idea: 'Idée du jour, de Wikilivres',
};

export function RecipeScreen({ id }: { id: string }) {
  const { book } = useServices();
  const [recipe, reload] = useAsync(() => book.get(id), [id]);
  if (recipe.state === 'loading') return <main className="screen" aria-busy="true" />;
  if (recipe.state === 'error' || recipe.data === undefined)
    return (
      <main className="screen">
        <a className="back" href="#/"><Icon name="back" />Mes recettes</a>
        <p className="notice notice--error">Cette recette n’existe plus.</p>
      </main>
    );
  return <RecipeView recipe={recipe.data} onChange={reload} />;
}

function RecipeView({ recipe, onChange }: { recipe: Recipe; onChange: () => void }) {
  const { book } = useServices();
  const [servings, setServings] = useState(recipe.servings ?? 0);
  const [showOriginal, setShowOriginal] = useState(false);
  const [cooking, setCooking] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [writing, setWriting] = useState(false);
  const lastNote = recipe.cookings.find((c) => c.note !== '');
  const coverUrl = usePhotoUrl(recipe.coverPhotoId) ?? recipe.imageUrl;
  useWakeLock(cooking);
  const factor = recipe.servings !== null && recipe.servings > 0 ? servings / recipe.servings : 1;
  const facts = [
    ['Préparation', formatMinutes(recipe.prepMinutes)],
    ['Cuisson', formatMinutes(recipe.cookMinutes)],
  ].filter(([, v]) => v !== '');

  return (
    <main className={`screen recipe ${cooking ? 'recipe--cooking' : ''}`}>
      <div className="recipe__bar">
        <a className="back" href="#/"><Icon name="back" />Mes recettes</a>
        <button type="button" className="icon-btn" aria-pressed={recipe.favorite} aria-label={recipe.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          onClick={() => void book.toggleFavorite(recipe.id).then(onChange)}>
          <Icon name="heart" />
        </button>
      </div>
      <header className="recipe__head">
        <h1>{recipe.title}</h1>
        <p className="byline">{ORIGIN[recipe.origin]}</p>
      </header>
      {recipe.cardPhotoIds.length > 0 && (
        <div className="seg" role="group" aria-label="Affichage">
          <button type="button" aria-pressed={!showOriginal} onClick={() => setShowOriginal(false)}>Recette</button>
          <button type="button" aria-pressed={showOriginal} onClick={() => setShowOriginal(true)}>Fiche d’origine</button>
        </div>
      )}
      {showOriginal && recipe.cardPhotoIds.length > 0 ? (
        <CardPages recipe={recipe} onChange={onChange} />
      ) : (
        <>
          {coverUrl !== null && <img key={coverUrl} className="recipe__image" src={coverUrl} alt="" onError={(e) => e.currentTarget.remove()} />}
          {recipe.coverPhotoId === null && !cooking && <CoverPicker url={null} onChange={(cover) => book.setCover(recipe.id, cover).then(onChange)} />}
          {lastNote !== undefined && <p className="notice"><Icon name="pen" /><span>{lastNote.note} <small>({formatDay(lastNote.day)})</small></span></p>}
          {facts.length > 0 && (
            <dl className="facts">
              {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {recipe.ingredients.length > 0 && (
            <section>
              <div className="stepper">
                <h2>Ingrédients</h2>
                {recipe.servings !== null && <Stepper value={servings} onChange={setServings} label="Nombre de personnes" />}
              </div>
              {recipe.servings !== null && <p className="muted">Pour {servings} personne{servings > 1 ? 's' : ''}</p>}
              <ul className="checks">
                {recipe.ingredients.map((line, i) => (
                  <li key={i}><label className="check"><input type="checkbox" /><span>{scaleIngredient(line, factor)}</span></label></li>
                ))}
              </ul>
            </section>
          )}
          {recipe.steps.length > 0 && (
            <section>
              <h2>Étapes</h2>
              <ol className="steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </section>
          )}
          {recipe.notes !== '' && (
            <section>
              <h2>Notes</h2>
              <p className="notes">{recipe.notes}</p>
            </section>
          )}
          {recipe.sourceUrl !== null && (
            <p><a className="link" href={recipe.sourceUrl} target="_blank" rel="noreferrer">Voir la recette d’origine</a></p>
          )}
          {!cooking && <CookingLog recipe={recipe} writing={writing} onWriting={setWriting} onChange={onChange} />}
        </>
      )}
      <div className="recipe__actions">
        <ShareButtons recipe={{ ...recipe, servings: recipe.servings === null ? null : servings, ingredients: recipe.ingredients.map((line) => scaleIngredient(line, factor)) }} />
        <a className="btn" href={`#/recette/${recipe.id}/modifier`}><Icon name="pen" />Modifier</a>
        {confirmDelete ? (
          <div className="confirm" role="alert">
            <p>Supprimer « {recipe.title} » ? C’est définitif.</p>
            <button type="button" className="btn btn--danger" onClick={() => void book.remove(recipe.id).then(() => go('/'))}>Oui, supprimer</button>
            <button type="button" className="link" onClick={() => setConfirmDelete(false)}>Annuler</button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirmDelete(true)}><Icon name="trash" />Supprimer</button>
        )}
      </div>
      <div className="cook-bar">
        <button type="button" className="btn btn--primary btn--wide" aria-pressed={cooking} onClick={() => { setCooking(!cooking); setWriting(cooking); setShowOriginal(false); }}>
          <Icon name="flame" />{cooking ? 'J’ai fini' : 'Je cuisine'}
        </button>
      </div>
    </main>
  );
}
