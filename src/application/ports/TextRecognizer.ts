export interface RecognizedText {
  readonly text: string;
  /** Mots lus avec peu de certitude, à faire vérifier. */
  readonly doubtful: readonly string[];
}

export interface TextRecognizer {
  /** Lit toutes les pages d'une fiche, dans l'ordre. */
  recognize(pages: readonly Blob[], onProgress?: (ratio: number) => void): Promise<RecognizedText>;
}
