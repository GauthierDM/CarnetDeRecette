export interface RecognizedText {
  readonly text: string;
  /** Mots lus avec peu de certitude, à faire vérifier. */
  readonly doubtful: readonly string[];
}

export interface TextRecognizer {
  recognize(image: Blob, onProgress?: (ratio: number) => void): Promise<RecognizedText>;
}
