import { useState } from 'react';
import { formatMinutes, totalMinutes } from '../../domain/Recipe';
import { BackupReminder } from '../components/BackupReminder';
import { Hint } from '../components/Hint';
import { Icon } from '../components/Icon';
import { Thumb } from '../components/Thumb';
import { useAsync } from '../hooks';
import { useServices } from '../services';

const FAVORITES = 'favoris';

export function RecipesScreen() {
  const { book } = useServices();
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<string | null>(null);
  const [families] = useAsync(() => book.families(), []);
  const [list] = useAsync(
    () => book.search({ query, familyId: chip === FAVORITES ? null : chip, favoritesOnly: chip === FAVORITES }),
    [query, chip],
  );
  const familyName = new Map(families.state === 'ready' ? families.data.map((f) => [f.id, f.name]) : []);
  const filtering = query !== '' || chip !== null;

  return (
    <main className="screen">
      <header className="screen__head">
        <h1>Mes recettes</h1>
        <a className="icon-btn" href="#/reglages" aria-label="Réglages">
          <Icon name="gear" />
        </a>
      </header>
      <label className="search">
        <Icon name="search" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Une recette, un ingrédient…" aria-label="Chercher une recette" />
      </label>
      <div className="chips" role="group" aria-label="Familles">
        <button type="button" className="chip" aria-pressed={chip === null} onClick={() => setChip(null)}>Tout</button>
        {families.state === 'ready' &&
          families.data.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={chip === f.id} onClick={() => setChip(f.id)}>{f.name}</button>
          ))}
        <button type="button" className="chip" aria-pressed={chip === FAVORITES} onClick={() => setChip(FAVORITES)}>Favoris</button>
      </div>
      <BackupReminder />
      <Hint id="ajouter">Pour ajouter une recette, touchez le <strong>+</strong> en bas de l’écran.</Hint>
      {list.state === 'loading' && <ul className="list" aria-busy="true">{[0, 1, 2].map((i) => <li key={i} className="row row--skeleton" />)}</ul>}
      {list.state === 'error' && <p className="notice notice--error">Impossible de lire le carnet : {list.error.message}</p>}
      {list.state === 'ready' && list.data.length === 0 && (
        <div className="empty">
          <h2>{filtering ? 'Aucune recette trouvée' : 'Votre carnet est vide'}</h2>
          <p>{filtering ? 'Essayez un autre mot, ou une autre famille.' : 'Commencez par photographier une fiche de votre classeur.'}</p>
          {!filtering && <a className="btn btn--primary btn--wide" href="#/scanner"><Icon name="camera" />Photographier une fiche</a>}
        </div>
      )}
      {list.state === 'ready' && list.data.length > 0 && (
        <ul className="list">
          {list.data.map((r) => {
            const time = formatMinutes(totalMinutes(r));
            const meta = [r.familyId === null ? null : familyName.get(r.familyId), time || null, r.favorite ? 'favori' : null].filter(Boolean).join(', ');
            return (
              <li key={r.id}>
                <a className="row" href={`#/recette/${r.id}`}>
                  <Thumb recipe={r} />
                  <span className="row__text">
                    <h3>{r.title}</h3>
                    {meta !== '' && <p>{meta}</p>}
                  </span>
                  <Icon name="chevron" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
