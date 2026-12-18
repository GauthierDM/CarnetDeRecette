import type { Family } from '../../domain/Family';

export interface FamilyRepository {
  all(): Promise<Family[]>;
  save(family: Family): Promise<void>;
  saveMany(families: readonly Family[]): Promise<void>;
  delete(id: string): Promise<void>;
}
