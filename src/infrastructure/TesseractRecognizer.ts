import type { TextRecognizer } from '../application/ports/TextRecognizer';

const DOUBT_BELOW = 60;

/** Lecture sur le téléphone, gratuite ; le moteur et le français se téléchargent au premier scan. */
export const tesseractRecognizer: TextRecognizer = {
  async recognize(pages, onProgress) {
    const { createWorker } = await import('tesseract.js');
    const texts: string[] = [];
    const doubtful = new Set<string>();
    const worker = await createWorker('fra', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') onProgress?.((texts.length + m.progress) / pages.length);
      },
    });
    try {
      for (const page of pages) {
        const { data } = await worker.recognize(page, {}, { text: true, blocks: true });
        const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
        for (const w of words) if (w.confidence < DOUBT_BELOW && w.text.length > 1) doubtful.add(w.text);
        texts.push(data.text);
      }
      return { text: texts.join('\n'), doubtful: [...doubtful] };
    } finally {
      await worker.terminate();
    }
  },
};
