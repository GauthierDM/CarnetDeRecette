import { useState } from 'react';
import { TabBar } from './components/TabBar';
import { useRoute } from './hooks';
import { AddScreen } from './screens/AddScreen';
import { EditScreen } from './screens/EditScreen';
import { IdeaScreen } from './screens/IdeaScreen';
import { IdeasScreen } from './screens/IdeasScreen';
import { RecipeScreen } from './screens/RecipeScreen';
import { RecipesScreen } from './screens/RecipesScreen';
import { ScanScreen } from './screens/ScanScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { Tutorial } from './screens/Tutorial';
import { useServices } from './services';

export function App() {
  const { prefs } = useServices();
  const [tutorial, setTutorial] = useState(() => !prefs.isDone('tutorial'));
  const [page = '', id, action] = useRoute();

  if (tutorial)
    return <Tutorial onDone={() => { prefs.markDone('tutorial'); setTutorial(false); }} />;

  const screens: Record<string, () => React.JSX.Element> = {
    '': () => <RecipesScreen />,
    recette: () => (id === undefined ? <RecipesScreen /> : action === 'modifier' ? <EditScreen id={id} /> : <RecipeScreen id={id} />),
    nouvelle: () => <EditScreen />,
    ajouter: () => <AddScreen />,
    scanner: () => <ScanScreen />,
    idees: () => <IdeasScreen />,
    idee: () => <IdeaScreen index={Number(id ?? 0)} />,
    reglages: () => <SettingsScreen onReplayTutorial={() => { prefs.reset('tutorial'); setTutorial(true); }} />,
  };
  const tab = page === '' ? '/' : page === 'ajouter' ? '/ajouter' : page === 'idees' ? '/idees' : null;

  return (
    <div className={`app ${tab === null ? '' : 'app--tabs'}`}>
      {(screens[page] ?? screens[''] ?? (() => null))()}
      {tab !== null && <TabBar current={tab} />}
    </div>
  );
}
