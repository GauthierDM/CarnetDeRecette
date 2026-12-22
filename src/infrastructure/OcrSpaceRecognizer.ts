import type { TextRecognizer } from '../application/ports/TextRecognizer';
import { shrinkPhoto } from './images';

interface OcrSpaceResponse {
  IsErroredOnProcessing: boolean;
  ErrorMessage?: string[] | string;
  ParsedResults?: { ParsedText: string }[];
}

async function readPage(apiKey: string, page: Blob): Promise<string> {
  const form = new FormData();
  form.append('apikey', apiKey);
  form.append('OCREngine', '3');
  form.append('language', 'fre');
  form.append('scale', 'true');
  form.append('file', await shrinkPhoto(page, 1500, 0.7), 'fiche.jpg');
  const response = await fetch('https://api.ocr.space/parse/image', { method: 'POST', body: form });
  const data = (await response.json()) as OcrSpaceResponse;
  if (!response.ok || data.IsErroredOnProcessing) throw new Error([data.ErrorMessage ?? 'Lecture impossible'].flat().join(' '));
  return (data.ParsedResults ?? []).map((r) => r.ParsedText).join('\n');
}

/** OCR.space, moteur 3 : lit l'écriture manuscrite. Offre gratuite : 25 000 photos par mois, 1 Mo par photo. */
export const ocrSpaceRecognizer = (apiKey: string): TextRecognizer => ({
  async recognize(pages, onProgress) {
    const texts: string[] = [];
    for (const page of pages) {
      onProgress?.((texts.length + 0.1) / pages.length);
      texts.push(await readPage(apiKey, page));
    }
    onProgress?.(1);
    return { text: texts.join('\n'), doubtful: [] };
  },
});
