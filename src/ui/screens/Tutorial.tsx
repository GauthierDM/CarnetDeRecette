import { useState } from 'react';
import { Icon } from '../components/Icon';
import { Logo } from '../components/Logo';
import { InstallCard } from '../install/InstallCard';

const STEPS = [
  {
    title: 'Bienvenue dans votre carnet',
    text: 'Toutes vos recettes au même endroit, même sans internet.',
    points: [
      { icon: 'camera', text: 'Photographiez une fiche écrite à la main' },
      { icon: 'search', text: 'Retrouvez-la en tapant un mot' },
      { icon: 'sun', text: 'Découvrez 10 idées chaque matin' },
    ],
  },
  {
    title: 'Une fiche, une photo',
    text: 'Touchez « Ajouter », puis « Photographier une fiche ». L’appli essaie de lire l’écriture ; vous corrigez ce qui est mal lu.',
    points: [
      { icon: 'image', text: 'La photo est toujours gardée, même si la lecture rate' },
      { icon: 'pen', text: 'Vous pouvez aussi écrire la recette ou coller un lien' },
    ],
  },
  {
    title: 'Dans la cuisine',
    text: 'Sur une recette, réglez le nombre de personnes, cochez les ingrédients prêts, et touchez « Je cuisine » : le texte grossit et l’écran reste allumé.',
    points: [{ icon: 'heart', text: 'Le cœur range vos préférées dans « Favoris »' }],
  },
] as const;

export function Tutorial({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step] ?? STEPS[0];
  const last = step === STEPS.length - 1;
  return (
    <main className="screen tuto">
      <Logo className="tuto__logo" />
      <div className="tuto__text">
        <p className="muted">Étape {step + 1} sur {STEPS.length}</p>
        <h1>{current.title}</h1>
        <p>{current.text}</p>
      </div>
      <ul className="tuto__list">
        {current.points.map((p) => (
          <li key={p.text}>
            <Icon name={p.icon} />
            <span>{p.text}</span>
          </li>
        ))}
      </ul>
      {last && <InstallCard />}
      <div className="tuto__actions">
        <button type="button" className="btn btn--primary btn--wide" onClick={() => (last ? onDone() : setStep(step + 1))}>
          {last ? 'C’est parti' : 'Suivant'}
        </button>
        {step > 0 ? (
          <button type="button" className="link" onClick={() => setStep(step - 1)}>Retour</button>
        ) : (
          <button type="button" className="link" onClick={onDone}>Passer le guide</button>
        )}
      </div>
    </main>
  );
}
