import { createContext, useContext, type ReactNode } from 'react';
import type { AppServices } from './composition';

const ServicesContext = createContext<AppServices | null>(null);

export function ServicesProvider({ value, children }: { value: AppServices; children: ReactNode }) {
  return <ServicesContext value={value}>{children}</ServicesContext>;
}

export function useServices(): AppServices {
  const value = useContext(ServicesContext);
  if (value === null) throw new Error('ServicesProvider manquant');
  return value;
}
