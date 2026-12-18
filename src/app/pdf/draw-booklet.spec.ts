import { jsPDF } from 'jspdf';
import cluepools from '../../../public/data/cluepools.json';
import { createCrossword, CROSSWORD_COUNT } from '../puzzles/crossword';
import wordlists from '../../../public/data/wordlists.json';
import { createDotGrid, DOT_GRID_LEVELS } from '../puzzles/dot-grid';
import { createNumberSearch, NUMBER_SEARCH_SIZES } from '../puzzles/number-search';
import { Puzzle } from '../puzzles/puzzle';
import { createSudoku, SUDOKU_LEVELS } from '../puzzles/sudoku';
import { createWordSearch } from '../puzzles/word-search';
import { drawBooklet } from './draw-booklet';
import { PdfBooklet, pdfFileName } from './export-booklet';
import { toPrintable } from './printable';
import { layoutWords } from './word-layout';

const MM_PER_PT = 25.4 / 72;

interface DrawnText {
  page: number;
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const puzzle = (title: string, size = 25, wordCount = 20, words = wordlists.lists[0].words) =>
  createWordSearch({ words, wordCount, size }, title, 1).puzzle;

/** Zeichnet das Heft und merkt sich, wo Texte und Rechtecke liegen. */
function draw(booklet: Partial<PdfBooklet> & { puzzles: Puzzle[] }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const texts: DrawnText[] = [];
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  const text = doc.text.bind(doc);
  const rect = doc.rect.bind(doc);
  doc.text = ((value: string, x: number, y: number, options?: { align?: string }) => {
    const width = doc.getTextWidth(value);
    const height = doc.getFontSize() * MM_PER_PT;
    const left = options?.align === 'center' ? x - width / 2 : x;
    texts.push({
      page: doc.getNumberOfPages(),
      text: value,
      left,
      right: left + width,
      top: y - height * 0.72,
      bottom: y + height * 0.21,
    });
    return text(value, x, y, options as never);
  }) as typeof doc.text;
  doc.rect = ((x: number, y: number, w: number, h: number, style?: never) => {
    rects.push({ x, y, w, h });
    return rect(x, y, w, h, style);
  }) as typeof doc.rect;
  const circle = doc.circle.bind(doc);
  doc.circle = ((x: number, y: number, r: number, style?: never) => {
    rects.push({ x: x - r, y: y - r, w: 2 * r, h: 2 * r });
    return circle(x, y, r, style);
  }) as typeof doc.circle;
  drawBooklet(doc, { title: '', withSolutions: false, ...booklet });
  return { doc, texts, rects, pages: doc.getNumberOfPages() };
}

function expectInsideMargins({ texts, rects }: ReturnType<typeof draw>) {
  const outside = texts.filter(
    (t) =>
      t.left < 24.99 ||
      t.right > 185.01 ||
      t.top < 24.9 ||
      // Nur die Seitenzahl steht im unteren Rand.
      (t.bottom > 277.01 && !/^\d+$/.test(t.text)),
  );
  expect(outside).toEqual([]);
  expect(rects.filter((r) => r.x < 24.99 || r.x + r.w > 185.01 || r.y + r.h > 277.01)).toEqual([]);
}

describe('drawBooklet', () => {
  it('ergibt für 71 Rätsel 1 Deckblatt, 71 Rätselseiten und 18 Lösungsseiten', () => {
    const puzzles = wordlists.lists.slice(0, 71).map((l) => puzzle(l.name, 25, 20, l.words));
    const result = draw({ title: 'Rätselheft für Oma', withSolutions: true, puzzles });
    expect(result.pages).toBe(90);
    expectInsideMargins(result);

    // Jeder Verweis nennt die Seite, auf der das Rätsel wirklich steht.
    const captions = result.texts.filter((t) => /, Seite \d+$/.test(t.text));
    expect(captions).toHaveLength(71);
    for (const { text } of captions) {
      const [, title, page] = /^(.*), Seite (\d+)$/.exec(text)!;
      expect(
        result.texts.some((t) => t.page === Number(page) && t.text === title),
        text,
      ).toBe(true);
    }
  });

  it('zählt Seiten ohne Deckblatt und ohne Lösungen richtig', () => {
    const puzzles = Array.from({ length: 5 }, (_, i) => puzzle(`Nr ${i}`));
    expect(draw({ puzzles }).pages).toBe(5);
    expect(draw({ puzzles, title: 'Heft' }).pages).toBe(6);
    expect(draw({ puzzles, withSolutions: true }).pages).toBe(7);
  });

  it('nummeriert alle Seiten außer dem Deckblatt', () => {
    const { texts } = draw({
      title: 'Heft',
      puzzles: [puzzle('A'), puzzle('B')],
      withSolutions: true,
    });
    const numbers = texts.filter((t) => /^\d+$/.test(t.text));
    expect(numbers.map((t) => [t.page, t.text])).toEqual([
      [2, '2'],
      [3, '3'],
      [4, '4'],
    ]);
  });

  it.each([15, 20, 25])('bleibt bei %i×%i in den Rändern, auch mit sehr vielen Wörtern', (size) => {
    const words = wordlists.lists.flatMap((l) => l.words);
    for (const count of [10, 30, 45, 80]) {
      const result = draw({
        withSolutions: true,
        puzzles: [puzzle('Sehr viele Wörter', size, count, words)],
      });
      expectInsideMargins(result);
    }
  });

  it('setzt Wörter auf der nächsten Seite fort und behält dabei alle', () => {
    const base = puzzle('Viele');
    const placements = Array.from({ length: 120 }, (_, i) => ({
      text: `Wort${String.fromCharCode(65 + (i % 26))}${'x'.repeat(i % 9)}q${i}`,
      cells: [{ x: 0, y: 0 }],
    }));
    const puzzles = [{ ...base, placements }, puzzle('Danach')];
    const result = draw({ puzzles, withSolutions: true });
    expectInsideMargins(result);
    const drawn = new Set(result.texts.map((t) => t.text));
    expect(placements.filter((p) => !drawn.has(p.text))).toEqual([]);
    expect(result.texts.some((t) => t.text === 'Lösungswörter (Fortsetzung)')).toBe(true);
    const next = result.texts.find((t) => t.text === 'Danach')!.page;
    expect(next).toBeGreaterThan(2);
    expect(drawn).toContain(`Danach, Seite ${next}`);
  });

  it('bricht lange Titel um', () => {
    const name = 'W'.repeat(60);
    const cover = 'Rätselheft für meine allerliebste Oma zum achtzigsten Geburtstag im schönen Mai';
    const result = draw({
      title: cover,
      withSolutions: true,
      puzzles: Array.from({ length: 4 }, () => puzzle(name)),
    });
    expectInsideMargins(result);
    const onCover = result.texts.filter((t) => t.page === 1).map((t) => t.text);
    expect(onCover.length).toBeGreaterThan(1);
    expect(onCover.join(' ')).toBe(cover);
  });

  it('mischt alle Arten, Punkteraster fehlen auf den Lösungsseiten', () => {
    const dots = DOT_GRID_LEVELS.map(({ points, lines }, i) =>
      createDotGrid({ type: 'dot-grid', columns: points, rows: points, lines }, 'Punkteraster', i),
    );
    const numbers = NUMBER_SEARCH_SIZES.map(({ size, count }, i) =>
      createNumberSearch(
        { type: 'number-search', minLength: 2, maxLength: 4, size, count },
        'Zahlensuche',
        i,
      )!,
    );
    const puzzles = [dots[0], puzzle('Wald'), numbers[0], dots[1], numbers[1], numbers[2], dots[2]];
    const result = draw({ puzzles, withSolutions: true });
    expect(result.pages).toBe(8);
    expectInsideMargins(result);
    expect(result.texts.filter((t) => t.text.includes(', Seite ')).map((t) => t.text)).toEqual([
      'Wald, Seite 2',
      'Zahlensuche, Seite 3',
      'Zahlensuche, Seite 5',
      'Zahlensuche, Seite 6',
    ]);
    expect(result.texts.filter((t) => t.text === 'Lösungszahlen')).toHaveLength(3);
    expect(draw({ puzzles: dots, withSolutions: true }).pages).toBe(3);
  });

  it('zeigt Sudokus mit Regel und auf den Lösungsseiten mit allen Ziffern', () => {
    const sudokus = SUDOKU_LEVELS.map(({ label, emptyCells }, i) =>
      createSudoku({ type: 'sudoku', emptyCells }, `Sudoku – ${label}`, i)!,
    );
    const dot = createDotGrid({ type: 'dot-grid', columns: 7, rows: 7, lines: 14 }, 'Punkte', 1);
    const puzzles = [sudokus[0], puzzle('Wald'), dot, ...sudokus.slice(1)];
    const result = draw({ puzzles, withSolutions: true });
    expect(result.pages).toBe(7 + 2);
    expectInsideMargins(result);
    expect(result.texts.filter((t) => t.text.includes(', Seite ')).map((t) => t.text)).toEqual([
      'Sudoku – Sehr leicht, Seite 1',
      'Wald, Seite 2',
      'Sudoku – Leicht, Seite 4',
      'Sudoku – Mittel, Seite 5',
      'Sudoku – Schwer, Seite 6',
      'Sudoku – Sehr schwer, Seite 7',
    ]);
    // Rätselseite: nur die Vorgaben. Lösungsseite: alle 81 Ziffern.
    const digits = (page: number) =>
      result.texts.filter((t) => t.page === page && /^[1-9]$/.test(t.text)).length;
    expect(digits(1)).toBe(81 - 36 + 1); // dazu die Seitenzahl 1
    expect(digits(8)).toBe(3 * 81 + 1); // drei Sudokus und die Wald-Lösung, dazu die Seitenzahl 8
    expect(result.texts.some((t) => t.text.startsWith('Trage die Ziffern'))).toBe(false);
  });

  it('zeigt Kreuzworträtsel mit Fragen, Lösungswort und Lösung, auch mit Fortsetzung', () => {
    const entries = cluepools.pools[0].entries;
    const normal = createCrossword(
      { type: 'crossword', entries, count: CROSSWORD_COUNT.default, withSolutionWord: true },
      'Bayern',
      1,
    )!;
    // Lange Fragen bei der größten Anzahl erzwingen eine Fortsetzungsseite.
    const long = createCrossword(
      {
        type: 'crossword',
        entries: entries.map((e) => ({
          ...e,
          clue: `${e.clue} ${'und noch mehr Text '.repeat(3)}`,
        })),
        count: CROSSWORD_COUNT.max,
        withSolutionWord: true,
      },
      'Lang',
      2,
    )!;
    const result = draw({ puzzles: [normal, long, puzzle('Wald')], withSolutions: true });
    expectInsideMargins(result);
    expect(result.texts.filter((t) => t.text.includes(', Seite ')).map((t) => t.text)).toEqual([
      'Bayern, Seite 1',
      'Lang, Seite 2',
      `Wald, Seite ${result.pages - 1}`,
    ]);
    expect(result.texts.some((t) => t.text === 'Fragen (Fortsetzung)')).toBe(true);
    expect(result.texts.filter((t) => t.page === 1 && t.text === 'Waagerecht')).toHaveLength(1);
    expect(result.texts.filter((t) => t.page === 1 && t.text === 'Lösungswort')).toHaveLength(1);

    // Jede Nummer steht im Gitter und vor ihrer Frage, auf Seite 1 alle Fragen vollständig.
    const firstPage = result.texts
      .filter((t) => t.page === 1)
      .map((t) => t.text)
      .join(' ');
    for (const entry of normal.entries) {
      const numbers = result.texts.filter((t) => t.page === 1 && t.text === String(entry.number));
      expect(numbers.length, `Nummer ${entry.number}`).toBeGreaterThanOrEqual(2);
      expect(firstPage).toContain(`${entry.clue} (${entry.cells.length})`);
    }
    const lastPage = result.texts.filter((t) => t.page === result.pages).map((t) => t.text);
    expect(lastPage).toContain(`Lösungswort: ${normal.solutionWord!.word}`);
    expect(lastPage).toContain(`Lösungswort: ${long.solutionWord!.word}`);
  });

  it('kodiert Umlaute so, wie die Standardschrift sie erwartet', () => {
    const { doc } = draw({ puzzles: [puzzle('ÄÖÜäöüß')] });
    expect(doc.output()).toContain('(\xc4\xd6\xdc\xe4\xf6\xfc\xdf) Tj');
  });
});

describe('Hilfsfunktionen', () => {
  it('ersetzt nur Zeichen, die der Schrift fehlen', () => {
    expect(toPrintable('Größe – „Öl“ & Café')).toBe('Größe – „Öl“ & Café');
    expect(toPrintable('Święta Łódź')).toBe('Swieta Lódz');
    expect(toPrintable('Oma 🌸')).toBe('Oma ?');
  });

  it('bildet einen gültigen Dateinamen', () => {
    expect(pdfFileName('Rätselheft für Oma')).toBe('Rätselheft für Oma.pdf');
    expect(pdfFileName(' a/b: "c"? ')).toBe('a b c.pdf');
    expect(pdfFileName('...')).toBe('raetselheft.pdf');
  });

  it('nimmt eine Spalte dazu, wenn die Zeilen nicht reichen', () => {
    const words = Array.from({ length: 8 }, (_, i) => `w${i}`);
    const columns = (rows: number) =>
      new Set(layoutWords(words, [rows], 2, 160, () => 20)[0].map((w) => w.x)).size;
    expect(columns(4)).toBe(2);
    expect(columns(3)).toBe(3);
  });
});
