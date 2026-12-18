import { useState } from 'react';
import type { Idea } from '../../application/ports/IdeaSource';
import { Hint } from '../components/Hint';
import { Icon } from '../components/Icon';
import { useAsync } from '../hooks';
import { useServices } from '../services';

const today = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export function IdeasScreen() {
  const { ideas } = useServices();
  const [list, retry] = useAsync(() => ideas.today(), []);
  const [kept, refreshKept] = useAsync(() => ideas.keptIds(), []);
  const keptUrls = kept.state === 'ready' ? kept.data : new Map<string, string>();

  return (
    <main className="screen">
      <header className="recipe__head">
        <h1>Idées du jour</h1>
        <p className="byline">{today().replace(/^./, (c) => c.toUpperCase())}, choisies pour vous</p>
      </header>
      <Hint id="idees">Touchez une idée pour la lire. Le cœur la range dans votre carnet.</Hint>
      {list.state === 'loading' && <div className="ideas-grid" aria-busy="true">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="idea idea--skeleton" />)}</div>}
      {list.state === 'error' && (
        <div className="empty">
          <h2>Pas d’idées pour l’instant</h2>
          <p>Il faut internet pour aller chercher les recettes du jour. Vérifiez la connexion, puis réessayez.</p>
          <button type="button" className="btn" onClick={retry}>Réessayer</button>
        </div>
      )}
      {list.state === 'ready' && (
        <div className="ideas-grid">
          {list.data.map((idea, i) => (
            <IdeaCard key={idea.key} idea={idea} index={i} keptId={keptUrls.get(idea.sourceUrl)} onKept={refreshKept} />
          ))}
        </div>
      )}
      <p className="tomorrow">Recettes de <a href="https://fr.wikibooks.org/wiki/Livre_de_cuisine" target="_blank" rel="noreferrer">Wikilivres</a>, licence CC BY-SA. Demain, dix autres idées.</p>
    </main>
  );
}

function IdeaCard({ idea, index, keptId, onKept }: { idea: Idea; index: number; keptId: string | undefined; onKept: () => void }) {
  const { ideas } = useServices();
  const [busy, setBusy] = useState(false);
  const keep = async () => {
    if (keptId !== undefined) return;
    setBusy(true);
    await ideas.keep(idea).finally(() => setBusy(false));
    onKept();
  };
  return (
    <article className={`idea ${index === 0 ? 'idea--first' : ''}`}>
      <a href={`#/idee/${index}`} className="idea__photo" data-initial={idea.title.charAt(0).toUpperCase()} aria-label={idea.title}>
        {idea.imageUrl !== null && <img src={idea.imageUrl} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}
      </a>
      <div className="idea__line">
        <a href={`#/idee/${index}`}><h2>{idea.title}</h2><p>{idea.family}</p></a>
        <button type="button" className="idea__keep" aria-pressed={keptId !== undefined} aria-busy={busy}
          aria-label={keptId !== undefined ? 'Déjà dans mon carnet' : 'Garder dans mon carnet'} onClick={() => void keep()}>
          <Icon name="heart" />
        </button>
      </div>
    </article>
  );
}
