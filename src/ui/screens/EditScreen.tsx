import { useState, type FormEvent } from 'react';
import { emptyDraft, type RecipeDraft } from '../../domain/Recipe';
import { splitLines } from '../../domain/text';
import { BlobImage } from '../components/BlobImage';
import { CoverPicker } from '../components/CoverPicker';
import { Icon } from '../components/Icon';
import { draftStore } from '../draftStore';
import { go, useAsync, useObjectUrl } from '../hooks';
import { useServices } from '../services';
import { usePhotoUrl } from '../usePhotoUrl';

export function EditScreen({ id }: { id?: string }) {
  const { book } = useServices();
  const [loaded] = useAsync(async () => {
    if (id !== undefined) return { draft: (await book.get(id)) ?? emptyDraft() };
    const pending = draftStore.take();
    return { ...pending, draft: { ...emptyDraft(), ...pending?.draft } };
  }, [id]);
  if (loaded.state !== 'ready') return <main className="screen" aria-busy="true" />;
  const { draft, cards, doubtful, failed } = loaded.data as { draft: RecipeDraft; cards?: readonly Blob[]; doubtful?: readonly string[]; failed?: boolean };
  return <RecipeForm id={id} initial={draft} cards={cards ?? []} doubtful={doubtful ?? []} failed={failed === true} />;
}

const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const toText = (lines: readonly string[]) => lines.join('\n');

function RecipeForm({ id, initial, cards, doubtful, failed }: { id: string | undefined; initial: RecipeDraft; cards: readonly Blob[]; doubtful: readonly string[]; failed: boolean }) {
  const { book } = useServices();
  const [families] = useAsync(() => book.families(), []);
  const [title, setTitle] = useState(initial.title);
  const [familyId, setFamilyId] = useState(initial.familyId);
  const [servings, setServings] = useState(initial.servings?.toString() ?? '');
  const [prep, setPrep] = useState(initial.prepMinutes?.toString() ?? '');
  const [cook, setCook] = useState(initial.cookMinutes?.toString() ?? '');
  const [ingredients, setIngredients] = useState(toText(initial.ingredients));
  const [steps, setSteps] = useState(toText(initial.steps));
  const [notes, setNotes] = useState(initial.notes);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // undefined : photo du plat inchangée ; null : retirée.
  const [cover, setCover] = useState<Blob | null | undefined>(undefined);
  const savedCoverUrl = usePhotoUrl(initial.coverPhotoId);
  const newCoverUrl = useObjectUrl(cover);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const draft: RecipeDraft = {
      ...initial, title, familyId, notes,
      servings: num(servings), prepMinutes: num(prep), cookMinutes: num(cook),
      ingredients: splitLines(ingredients), steps: splitLines(steps),
    };
    setSaving(true);
    try {
      const saved = id === undefined ? await book.create(draft, { cards, cover: cover ?? undefined }) : await book.update(id, draft);
      if (id !== undefined && cover !== undefined) await book.setCover(id, cover);
      go(`/recette/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  return (
    <main className="screen">
      <a className="back" href={id === undefined ? '#/ajouter' : `#/recette/${id}`}><Icon name="back" />Retour</a>
      <h1>{initial.origin === 'scan' && id === undefined ? 'Vérifiez la recette' : id === undefined ? 'Nouvelle recette' : 'Modifier la recette'}</h1>
      {initial.origin === 'scan' && id === undefined && (
        <>
          <p className="notice"><Icon name="info" /><span>
            {failed
              ? 'La fiche n’a pas pu être lue. Donnez-lui au moins un titre : la photo est gardée.'
              : doubtful.length > 0 ? 'Relisez surtout ces mots, peut-être mal lus : ' : 'Relisez le texte : l’écriture à la main est parfois mal lue.'}
            {doubtful.slice(0, 12).map((w) => <mark key={w}>{w}</mark>)}
          </span></p>
          {cards.length > 0 && (
            <div className="original">
              <div className="original__pages">{cards.map((card, i) => <BlobImage key={i} blob={card} alt={`Photo de la fiche, page ${i + 1}`} />)}</div>
              <p className="byline">La photo est gardée telle quelle, même si la lecture échoue.</p>
            </div>
          )}
        </>
      )}
      <form className="form" onSubmit={(e) => void submit(e)}>
        <label className="field"><span>Titre</span><input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <CoverPicker url={cover === undefined ? savedCoverUrl : newCoverUrl} onChange={setCover} />
        <fieldset className="field">
          <legend>Famille</legend>
          <div className="chips chips--wrap">
            {families.state === 'ready' && families.data.map((f) => (
              <button key={f.id} type="button" className="chip" aria-pressed={familyId === f.id} onClick={() => setFamilyId(familyId === f.id ? null : f.id)}>{f.name}</button>
            ))}
          </div>
        </fieldset>
        <div className="field-row">
          <label className="field"><span>Personnes</span><input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value)} /></label>
          <label className="field"><span>Préparation (min)</span><input inputMode="numeric" value={prep} onChange={(e) => setPrep(e.target.value)} /></label>
          <label className="field"><span>Cuisson (min)</span><input inputMode="numeric" value={cook} onChange={(e) => setCook(e.target.value)} /></label>
        </div>
        <label className="field"><span>Ingrédients</span><textarea rows={6} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'200 g de farine\n3 œufs'} /><small>Un ingrédient par ligne</small></label>
        <label className="field"><span>Étapes</span><textarea rows={8} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={'Préchauffer le four\nMélanger…'} /><small>Une étape par ligne</small></label>
        <label className="field"><span>Notes</span><textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Astuces, d’où vient la recette…" /></label>
        {error !== null && <p className="notice notice--error" role="alert">{error}</p>}
        <button type="submit" className="btn btn--primary btn--wide" disabled={saving} aria-busy={saving}>
          {id === undefined ? 'Enregistrer dans mon carnet' : 'Enregistrer'}
        </button>
      </form>
    </main>
  );
}
