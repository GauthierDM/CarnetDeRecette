import type { TextRecognizer } from '../application/ports/TextRecognizer';

const DOUBT_BELOW = 60;

/** Lecture sur le téléphone, gratuite ; le moteur et le français se téléchargent au premier scan. */
export const tesseractRecognizer: TextRecognizer = {
  async recognize(image, onProgress) {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('fra', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') onProgress?.(m.progress);
      },
    });
    try {
      const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
      const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
      const doubtful = [...new Set(words.filter((w) => w.confidence < DOUBT_BELOW && w.text.length > 1).map((w) => w.text))];
      return { text: data.text, doubtful };
    } finally {
      await worker.terminate();
    }
  },
};
