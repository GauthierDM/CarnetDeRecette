import type { TextRecognizer } from '../application/ports/TextRecognizer';
import { shrinkPhoto } from './images';

const PROMPT = `Recopie fidèlement cette fiche de recette écrite à la main, en français.
Réponds en texte brut, sans mise en forme, dans cet ordre :
- première ligne : le titre ;
- une ligne « Ingrédients », puis un ingrédient par ligne ;
- une ligne « Préparation », puis une étape par ligne ;
- si tu as hésité sur des mots, une dernière ligne « Douteux : mot1, mot2 ».
Plusieurs photos sont les pages d'une même fiche (recto, verso) : fais-en une seule recette, sans répéter le titre.
N'invente rien : un mot illisible s'écrit [?].`;

const toBase64 = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message: string };
}

/** Gemini Flash-Lite, offre gratuite d'AI Studio : la meilleure lecture du manuscrit. */
export const geminiRecognizer = (apiKey: string, model: string): TextRecognizer => ({
  async recognize(pages, onProgress) {
    onProgress?.(0.1);
    const images = await Promise.all(
      pages.map(async (page) => ({ inline_data: { mime_type: 'image/jpeg', data: await toBase64(await shrinkPhoto(page, 1600, 0.8)) } })),
    );
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ parts: [...images, { text: PROMPT }] }],
        generationConfig: { temperature: 0 },
      }),
    });
    onProgress?.(0.9);
    const data = (await response.json()) as GeminiResponse;
    if (!response.ok) throw new Error(data.error?.message ?? `Gemini ne répond pas (${response.status})`);
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
    const doubtLine = /^\s*douteux\s*:\s*(.*)$/im.exec(text);
    onProgress?.(1);
    return {
      text: text.replace(/^\s*douteux\s*:.*$/im, '').trim(),
      doubtful: (doubtLine?.[1] ?? '').split(',').map((w) => w.trim()).filter(Boolean),
    };
  },
});
