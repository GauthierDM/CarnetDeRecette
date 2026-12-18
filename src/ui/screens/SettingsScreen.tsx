import { useRef, useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { useAsync } from '../hooks';
import { InstallCard } from '../install/InstallCard';
import { useServices } from '../services';

export function SettingsScreen({ onReplayTutorial }: { onReplayTutorial: () => void }) {
  const { book, backup } = useServices();
  const [families, reload] = useAsync(() => book.families(), []);
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    await book.addFamily(name);
    setName('');
    reload();
  };

  const exportFile = async () => {
    const blob = new Blob([await backup.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `carnet-de-recettes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (f: File | undefined) => {
    if (f === undefined) return;
    try {
      const count = await backup.importJson(await f.text());
      setMessage(`${count} recette${count > 1 ? 's' : ''} ajoutée${count > 1 ? 's' : ''} au carnet.`);
      reload();
    } catch {
      setMessage('Ce fichier n’est pas une sauvegarde du carnet.');
    }
  };

  return (
    <main className="screen">
      <a className="back" href="#/"><Icon name="back" />Mes recettes</a>
      <h1>Réglages</h1>
      <section className="panel">
        <h2>Familles</h2>
        <ul className="list">
          {families.state === 'ready' && families.data.map((f) => (
            <li key={f.id} className="row row--plain">
              <span>{f.name}</span>
              <button type="button" className="icon-btn" aria-label={`Supprimer la famille ${f.name}`} onClick={() => void book.removeFamily(f.id).then(reload)}>
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
        <form className="inline-form" onSubmit={(e) => void add(e)}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nouvelle famille" aria-label="Nouvelle famille" required />
          <button type="submit" className="btn">Ajouter</button>
        </form>
      </section>
      <section className="panel">
        <h2>Sauvegarde</h2>
        <p>Gardez une copie du carnet (avec les photos) ou reprenez une sauvegarde, même de l’ancienne version.</p>
        <div className="button-row">
          <button type="button" className="btn" onClick={() => void exportFile()}>Exporter</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>Importer</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void importFile(e.target.files?.[0])} />
        {message !== null && <p className="notice" role="status">{message}</p>}
      </section>
      <InstallCard />
      <button type="button" className="btn btn--wide" onClick={onReplayTutorial}>Revoir le guide</button>
    </main>
  );
}
