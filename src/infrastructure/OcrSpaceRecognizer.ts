import type { TextRecognizer } from '../application/ports/TextRecognizer';
import { shrinkPhoto } from './images';

interface OcrSpaceResponse {
  IsErroredOnProcessing: boolean;
  ErrorMessage?: string[] | string;
  ParsedResults?: { ParsedText: string }[];
}

/** OCR.space, moteur 3 : lit l'écriture manuscrite. Offre gratuite : 25 000 photos par mois, 1 Mo par photo. */
export const ocrSpaceRecognizer = (apiKey: string): TextRecognizer => ({
  async recognize(image, onProgress) {
    onProgress?.(0.1);
    const form = new FormData();
    form.append('apikey', apiKey);
    form.append('OCREngine', '3');
    form.append('language', 'fre');
    form.append('scale', 'true');
    form.append('file', await shrinkPhoto(image, 1500, 0.7), 'fiche.jpg');
    const response = await fetch('https://api.ocr.space/parse/image', { method: 'POST', body: form });
    onProgress?.(0.9);
    const data = (await response.json()) as OcrSpaceResponse;
    if (!response.ok || data.IsErroredOnProcessing) throw new Error([data.ErrorMessage ?? 'Lecture impossible'].flat().join(' '));
    onProgress?.(1);
    return { text: (data.ParsedResults ?? []).map((r) => r.ParsedText).join('\n'), doubtful: [] };
  },
});
