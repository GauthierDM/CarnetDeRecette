export interface Family {
  readonly id: string;
  readonly name: string;
  readonly order: number;
}

export const defaultFamilies: readonly Omit<Family, 'id'>[] = [
  { name: 'Entrées', order: 0 },
  { name: 'Plats', order: 1 },
  { name: 'Desserts', order: 2 },
  { name: 'Boissons', order: 3 },
];
