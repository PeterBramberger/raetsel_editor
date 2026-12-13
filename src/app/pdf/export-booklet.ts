import { Puzzle } from '../puzzles/puzzle';

export interface PdfBooklet {
  /** Leer heißt: kein Deckblatt. */
  title: string;
  withSolutions: boolean;
  puzzles: readonly Puzzle[];
}

/** Lädt jsPDF erst bei Bedarf, damit die App schnell startet. */
export async function createBookletBlob(booklet: PdfBooklet): Promise<Blob> {
  const [{ jsPDF }, { drawBooklet }] = await Promise.all([
    import('jspdf'),
    import('./draw-booklet'),
  ]);
  // Dem Browser Zeit geben, „PDF wird erstellt“ anzuzeigen, bevor das Zeichnen ihn beschäftigt.
  await new Promise((resolve) => setTimeout(resolve, 50));
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  drawBooklet(doc, booklet);
  return doc.output('blob');
}

export function pdfFileName(title: string): string {
  const name = title
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[ .]+|[ .]+$/g, '');
  return `${name || 'raetselheft'}.pdf`;
}
