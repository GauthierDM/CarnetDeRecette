import { useState } from 'react';
import { Icon } from '../components/Icon';
import { go, useAsync } from '../hooks';
import { useServices } from '../services';

export function IdeaScreen({ index }: { index: number }) {
  const { ideas } = useServices();
  const [busy, setBusy] = useState(false);
  const [data] = useAsync(async () => {
    const idea = (await ideas.today())[index];
    if (idea === undefined) throw new Error('Idée introuvable.');
    const [detail, kept] = await Promise.all([ideas.detail(idea), ideas.keptIds()]);
    return { idea, detail, keptId: kept.get(idea.sourceUrl) };
  }, [index]);

  if (data.state === 'loading') return <main className="screen" aria-busy="true"><p className="muted">Chargement de la recette…</p></main>;
  if (data.state === 'error')
    return (
      <main className="screen">
        <a className="back" href="#/idees"><Icon name="back" />Idées du jour</a>
        <p className="notice notice--error">Recette indisponible : {data.error.message}</p>
      </main>
    );
  const { idea, detail, keptId } = data.data;
  const keep = async () => {
    setBusy(true);
    const recipe = await ideas.keep(idea);
    go(`/recette/${recipe.id}`);
  };

  return (
    <main className="screen recipe">
      <a className="back" href="#/idees"><Icon name="back" />Idées du jour</a>
      <header className="recipe__head">
        <h1>{idea.title}</h1>
        <p className="byline">{idea.family}, recette de Wikilivres</p>
      </header>
      {idea.imageUrl !== null && <img className="recipe__image" src={idea.imageUrl} alt="" onError={(e) => e.currentTarget.remove()} />}
      {detail.ingredients.length > 0 && (
        <section><h2>Ingrédients</h2><ul className="bullets">{detail.ingredients.map((l, i) => <li key={i}>{l}</li>)}</ul></section>
      )}
      {detail.steps.length > 0 && (
        <section><h2>Étapes</h2><ol className="steps">{detail.steps.map((s, i) => <li key={i}>{s}</li>)}</ol></section>
      )}
      {detail.ingredients.length === 0 && detail.steps.length === 0 && <p>Cette page est présentée autrement : ouvrez-la sur Wikilivres.</p>}
      <p><a className="link" href={idea.sourceUrl} target="_blank" rel="noreferrer">Lire sur Wikilivres</a></p>
      <div className="cook-bar">
        {keptId !== undefined ? (
          <a className="btn btn--wide" href={`#/recette/${keptId}`}>Déjà dans mon carnet</a>
        ) : (
          <button type="button" className="btn btn--primary btn--wide" disabled={busy} onClick={() => void keep()}>
            <Icon name="heart" />Garder dans mon carnet
          </button>
        )}
      </div>
    </main>
  );
}
