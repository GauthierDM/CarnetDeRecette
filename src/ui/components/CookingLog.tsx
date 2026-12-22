import { useState, type FormEvent } from 'react';
import type { Recipe } from '../../domain/Recipe';
import { formatDay } from '../../domain/days';
import { useServices } from '../services';
import { Icon } from './Icon';

interface CookingLogProps {
  readonly recipe: Recipe;
  readonly writing: boolean;
  readonly onWriting: (writing: boolean) => void;
  readonly onChange: () => void;
}

/** « Je l'ai faite » : la date et une remarque pour la prochaine fois. */
export function CookingLog({ recipe, writing, onWriting, onChange }: CookingLogProps) {
  const { book } = useServices();
  const [note, setNote] = useState('');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    await book.addCooking(recipe.id, note);
    setNote('');
    onWriting(false);
    onChange();
  };

  return (
    <section className="cookings">
      <h2>Je l’ai faite</h2>
      {writing ? (
        <form className="panel" ref={(form) => form?.scrollIntoView({ block: 'center' })} onSubmit={(e) => void save(e)}>
          <label className="field">
            <span>Une remarque pour la prochaine fois ?</span>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Moins de sucre, 5 minutes de plus…" />
            <small>Vous pouvez laisser vide</small>
          </label>
          <div className="button-row">
            <button type="submit" className="btn btn--primary">Enregistrer</button>
            <button type="button" className="link" onClick={() => onWriting(false)}>Annuler</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn" onClick={() => onWriting(true)}><Icon name="check" />Je l’ai faite aujourd’hui</button>
      )}
      {recipe.cookings.length > 0 && (
        <ul className="list">
          {recipe.cookings.map((c, i) => (
            <li key={i} className="row row--plain">
              <span className="row__text">{formatDay(c.day)}{c.note !== '' && <p>{c.note}</p>}</span>
              <button type="button" className="icon-btn" aria-label={`Effacer le ${formatDay(c.day)}`} onClick={() => void book.removeCooking(recipe.id, c).then(onChange)}>
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
