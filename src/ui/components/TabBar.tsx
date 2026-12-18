import { Icon, type IconName } from './Icon';

const TABS: { path: string; label: string; icon: IconName; extra?: string }[] = [
  { path: '/', label: 'Mes recettes', icon: 'book' },
  { path: '/ajouter', label: 'Ajouter', icon: 'plus', extra: 'tab--add' },
  { path: '/idees', label: 'Idées du jour', icon: 'sun' },
];

export const TabBar = ({ current }: { current: string }) => (
  <nav className="tabs" aria-label="Navigation">
    {TABS.map((t) => (
      <a key={t.path} className={`tab ${t.extra ?? ''}`} href={`#${t.path}`} aria-current={current === t.path ? 'page' : undefined}>
        <Icon name={t.icon} />
        {t.label}
      </a>
    ))}
  </nav>
);
