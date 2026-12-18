import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { draftStore } from '../draftStore';
import { go } from '../hooks';
import { useServices } from '../services';

export function AddScreen() {
  const { links } = useServices();
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });

  const importLink = async (e: FormEvent) => {
    e.preventDefault();
    setStatus({ busy: true, error: null });
    try {
      draftStore.set({ draft: await links.fromUrl(url.trim()) });
      go('/nouvelle');
    } catch (err) {
      setStatus({ busy: false, error: err instanceof Error ? err.message : 'Lien illisible.' });
    }
  };

  return (
    <main className="screen">
      <h1>Ajouter une recette</h1>
      <a className="choice choice--main" href="#/scanner">
        <Icon name="camera" />
        <span><strong>Photographier une fiche</strong>Une recette écrite à la main ou découpée</span>
      </a>
      <a className="choice" href="#/nouvelle">
        <Icon name="pen" />
        <span><strong>L’écrire moi-même</strong>Titre, ingrédients, étapes</span>
      </a>
      <form className="choice choice--form" onSubmit={(e) => void importLink(e)}>
        <label htmlFor="lien"><Icon name="link" /><span><strong>Coller un lien</strong>Marmiton, 750g, Ôdélices…</span></label>
        <div className="inline-form">
          <input id="lien" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.marmiton.org/…" />
          <button type="submit" className="btn" disabled={status.busy} aria-busy={status.busy}>{status.busy ? 'Lecture…' : 'Remplir'}</button>
        </div>
        {status.error !== null && <p className="notice notice--error" role="alert">{status.error}</p>}
      </form>
    </main>
  );
}
