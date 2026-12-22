import type { RecipeDraft } from '../domain/Recipe';

export interface PendingDraft {
  readonly draft: Partial<RecipeDraft>;
  readonly cards?: readonly Blob[];
  readonly doubtful?: readonly string[];
  readonly failed?: boolean;
}

let pending: PendingDraft | null = null;

/** Brouillon passé d'un écran à l'autre (scan ou lien → formulaire). */
export const draftStore = {
  set: (d: PendingDraft) => void (pending = d),
  take: (): PendingDraft | null => {
    const d = pending;
    pending = null;
    return d;
  },
};
