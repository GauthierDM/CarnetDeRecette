export interface Preferences {
  /** Identifiant aléatoire de l'appareil : les idées du jour diffèrent d'une personne à l'autre. */
  userSeed(): string;
  isDone(flag: string): boolean;
  markDone(flag: string): void;
  reset(flag: string): void;
  value(key: string): string | null;
  setValue(key: string, value: string): void;
}
