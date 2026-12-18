import type { jsPDF } from 'jspdf';
import { crosswordClues } from '../puzzles/crossword';
import {
  cellSize,
  CrosswordPuzzle,
  DotGridPuzzle,
  SearchPuzzle,
  solutionCells,
  solutionHeading,
  SudokuPuzzle,
  wordColumns,
} from '../puzzles/puzzle';
import type { PdfBooklet } from './export-booklet';
import { toPrintable } from './printable';
import { layoutWords, PositionedWord } from './word-layout';

// Alle Maße in mm, Schriftgrößen in pt.
const PAGE = { width: 210, height: 297 };
const MARGIN = { left: 25, right: 25, top: 25, bottom: 20 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right;
const CONTENT_BOTTOM = PAGE.height - MARGIN.bottom;
const PAGE_NUMBER_Y = PAGE.height - 11;

const MM_PER_PT = 25.4 / 72;
const CAP_HEIGHT = 0.718; // Höhe der Großbuchstaben in Helvetica
/** Schriftgröße in pt je mm Zellbreite: 14 pt bei 6,4 mm, etwa 26 pt bei 12 mm. */
const FONT_PER_CELL = 14 / 6.4;
const COVER_FONT = 36;
const TITLE_FONT = 22;
const HEADING_FONT = 14;
const WORD_FONT = 12;
const WORD_LINE = 6;
const DOT_GRID_WIDTH = 100;
const DOT_RADIUS = 1;
const DOT_LINE_WIDTH = 1;
/** Abstand des Rahmens zu den äußeren Punkten. */
const DOT_FRAME_PADDING = 5;
const SUDOKU_CELL = 16;
const SUDOKU_FONT = 28;
const SUDOKU_THIN_LINE = 0.3;
const SUDOKU_BOX_LINE = 0.8;
const CROSSWORD_CELL = 10;
const CROSSWORD_NUMBER_FONT = 7;
const CROSSWORD_CIRCLE = 1.7;
const CLUE_GAP = 8;
const CLUE_COLUMN = (CONTENT_WIDTH - CLUE_GAP) / 2;
const CLUE_NUMBER_WIDTH = 8;
const SOLUTION_WIDTH = 75;
const SOLUTION_CAPTION_FONT = 11;
const SOLUTIONS_PER_PAGE = 4;

interface PuzzleLayout {
  puzzle: SearchPuzzle;
  titleLines: string[];
  gridTop: number;
  headingY: number;
  /** Wörter je Seite. Fast immer ist es nur eine. */
  wordPages: PositionedWord[][];
}

const lineHeight = (font: number) => font * MM_PER_PT * 1.2;
const capHeight = (font: number) => font * MM_PER_PT * CAP_HEIGHT;

/** Grundlinie der ersten Wortzeile auf einer Fortsetzungsseite. */
const CONTINUED_WORDS_TOP = MARGIN.top + capHeight(HEADING_FONT) + WORD_LINE + 1;

/** Zeichnet Deckblatt, Rätsel und Lösungen in ein leeres A4-Dokument. */
export function drawBooklet(doc: jsPDF, { title, withSolutions, puzzles }: PdfBooklet): void {
  let page = 0;
  const nextPage = () => {
    if (page > 0) doc.addPage();
    page++;
  };
  const numberedPage = () => {
    nextPage();
    setFont(doc, 11);
    doc.text(String(page), PAGE.width / 2, PAGE_NUMBER_Y, { align: 'center' });
  };

  if (title.trim()) {
    nextPage();
    drawCover(doc, title);
  }

  const references: { puzzle: SearchPuzzle | SudokuPuzzle | CrosswordPuzzle; page: number }[] = [];
  for (const puzzle of puzzles) {
    if (puzzle.type === 'dot-grid') {
      numberedPage();
      drawDotGridPuzzle(doc, puzzle); // steht nicht auf den Lösungsseiten, die Figur ist schon da
      continue;
    }
    if (puzzle.type === 'sudoku') {
      numberedPage();
      references.push({ puzzle, page });
      drawSudokuPuzzle(doc, puzzle);
      continue;
    }
    if (puzzle.type === 'crossword') {
      numberedPage();
      references.push({ puzzle, page });
      drawCrosswordPuzzle(doc, puzzle, numberedPage);
      continue;
    }
    const layout = layoutPuzzle(doc, puzzle);
    numberedPage();
    references.push({ puzzle, page });
    drawPuzzle(doc, layout);
    for (const words of layout.wordPages.slice(1)) {
      numberedPage();
      drawHeading(
        doc,
        `${solutionHeading(puzzle)} (Fortsetzung)`,
        MARGIN.top + capHeight(HEADING_FONT),
      );
      drawWords(doc, words, CONTINUED_WORDS_TOP);
    }
  }

  if (!withSolutions) return;
  references.forEach((reference, i) => {
    const slot = i % SOLUTIONS_PER_PAGE;
    if (slot === 0) numberedPage();
    drawSolution(doc, reference.puzzle, reference.page, slot);
  });
}

function setFont(doc: jsPDF, size: number, style: 'normal' | 'bold' = 'normal'): void {
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
}

function drawCover(doc: jsPDF, title: string): void {
  setFont(doc, COVER_FONT, 'bold');
  const lines: string[] = doc.splitTextToSize(toPrintable(title), CONTENT_WIDTH);
  const top = PAGE.height * 0.4 - (lines.length * lineHeight(COVER_FONT)) / 2;
  lines.forEach((line, i) =>
    doc.text(line, PAGE.width / 2, top + (i + 1) * lineHeight(COVER_FONT), { align: 'center' }),
  );
}

function layoutPuzzle(doc: jsPDF, puzzle: SearchPuzzle): PuzzleLayout {
  setFont(doc, TITLE_FONT, 'bold');
  const titleLines: string[] = doc.splitTextToSize(toPrintable(puzzle.title), CONTENT_WIDTH);
  const gridTop =
    MARGIN.top + capHeight(TITLE_FONT) + (titleLines.length - 1) * lineHeight(TITLE_FONT) + 5;
  const headingY = gridTop + puzzle.grid.length * cellSize(puzzle) + 6 + capHeight(HEADING_FONT);

  setFont(doc, WORD_FONT);
  // 1,5 mm bleiben für Unterlängen wie beim g.
  const rowsFrom = (top: number) => Math.floor((CONTENT_BOTTOM - 1.5 - top) / WORD_LINE) + 1;
  const wordPages = layoutWords(
    puzzle.placements.map((p) => toPrintable(p.text)),
    [rowsFrom(headingY + WORD_LINE + 1), rowsFrom(CONTINUED_WORDS_TOP)],
    wordColumns(puzzle),
    CONTENT_WIDTH,
    (word) => doc.getTextWidth(word),
  );
  return { puzzle, titleLines, gridTop, headingY, wordPages };
}

function drawTitle(doc: jsPDF, lines: readonly string[]): void {
  setFont(doc, TITLE_FONT, 'bold');
  lines.forEach((line, i) =>
    doc.text(line, MARGIN.left, MARGIN.top + capHeight(TITLE_FONT) + i * lineHeight(TITLE_FONT)),
  );
}

/** Oben das leere Raster zum Bearbeiten, unten die vorgezeichnete Figur. */
function drawDotGridPuzzle(doc: jsPDF, puzzle: DotGridPuzzle): void {
  drawTitle(doc, [toPrintable(puzzle.title)]);
  const left = MARGIN.left + DOT_FRAME_PADDING;
  drawDotGrid(doc, puzzle, left, MARGIN.top + 17, false);
  drawDotGrid(doc, puzzle, left, CONTENT_BOTTOM - DOT_GRID_WIDTH - 8, true);
}

function drawDotGrid(
  doc: jsPDF,
  { columns, rows, edges }: DotGridPuzzle,
  left: number,
  top: number,
  withFigure: boolean,
): void {
  const x = (column: number) => left + (column * DOT_GRID_WIDTH) / (columns - 1);
  const y = (row: number) => top + (row * DOT_GRID_WIDTH) / (rows - 1);
  if (withFigure) {
    doc.setLineWidth(DOT_LINE_WIDTH);
    for (const [from, to] of edges) doc.line(x(from.x), y(from.y), x(to.x), y(to.y));
  }
  doc.setLineWidth(0.3);
  doc.rect(
    left - DOT_FRAME_PADDING,
    top - DOT_FRAME_PADDING,
    DOT_GRID_WIDTH + 2 * DOT_FRAME_PADDING,
    DOT_GRID_WIDTH + 2 * DOT_FRAME_PADDING,
  );
  doc.setFillColor(0, 0, 0);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      doc.circle(x(column), y(row), DOT_RADIUS, 'F');
    }
  }
}

function drawPuzzle(doc: jsPDF, layout: PuzzleLayout): void {
  drawTitle(doc, layout.titleLines);
  drawGrid(doc, layout.puzzle, MARGIN.left, layout.gridTop, cellSize(layout.puzzle), false);
  drawHeading(doc, solutionHeading(layout.puzzle), layout.headingY);
  drawWords(doc, layout.wordPages[0], layout.headingY + WORD_LINE + 1);
}

function drawHeading(doc: jsPDF, text: string, y: number): void {
  setFont(doc, HEADING_FONT, 'bold');
  doc.text(text, MARGIN.left, y);
}

function drawWords(doc: jsPDF, words: readonly PositionedWord[], top: number): void {
  setFont(doc, WORD_FONT);
  for (const { text, x, row } of words) doc.text(text, MARGIN.left + x, top + row * WORD_LINE);
}

function drawGrid(
  doc: jsPDF,
  puzzle: SearchPuzzle,
  left: number,
  top: number,
  cell: number,
  withSolution: boolean,
): void {
  const columns = puzzle.grid[0].length;
  const font = cell * FONT_PER_CELL;
  const solution = withSolution ? solutionCells(puzzle) : new Set<number>();

  // Erst alle Flächen, dann die Buchstaben, damit keine Fläche einen Buchstaben anschneidet.
  doc.setFillColor(210, 210, 210);
  for (const key of solution) {
    const x = key % columns;
    const y = Math.floor(key / columns);
    doc.rect(left + x * cell, top + y * cell, cell, cell, 'F');
  }
  puzzle.grid.forEach((row, y) =>
    row.forEach((letter, x) => {
      setFont(doc, font, solution.has(y * columns + x) ? 'bold' : 'normal');
      doc.text(letter, left + (x + 0.5) * cell, top + (y + 0.5) * cell + capHeight(font) / 2, {
        align: 'center',
      });
    }),
  );
  doc.setLineWidth(0.3);
  doc.rect(left, top, columns * cell, puzzle.grid.length * cell);
}

function drawSudokuPuzzle(doc: jsPDF, puzzle: SudokuPuzzle): void {
  setFont(doc, TITLE_FONT, 'bold');
  const titleLines: string[] = doc.splitTextToSize(toPrintable(puzzle.title), CONTENT_WIDTH);
  drawTitle(doc, titleLines);
  const gridTop =
    MARGIN.top + capHeight(TITLE_FONT) + (titleLines.length - 1) * lineHeight(TITLE_FONT) + 5;
  drawSudokuGrid(doc, puzzle, MARGIN.left, gridTop, SUDOKU_CELL, false);
}

/** Vorgaben schwarz, mit Lösung kommen die übrigen Ziffern grau dazu. */
function drawSudokuGrid(
  doc: jsPDF,
  { givens, solution }: SudokuPuzzle,
  left: number,
  top: number,
  cell: number,
  withSolution: boolean,
): void {
  const font = (cell * SUDOKU_FONT) / SUDOKU_CELL;
  givens.forEach((row, y) =>
    row.forEach((given, x) => {
      if (given === null && !withSolution) return;
      setFont(doc, font, given !== null && withSolution ? 'bold' : 'normal');
      doc.setTextColor(given === null ? 120 : 0);
      doc.text(
        String(given ?? solution[y][x]),
        left + (x + 0.5) * cell,
        top + (y + 0.5) * cell + capHeight(font) / 2,
        { align: 'center' },
      );
    }),
  );
  doc.setTextColor(0);

  const size = 9 * cell;
  const scale = cell / SUDOKU_CELL;
  for (let i = 1; i < 9; i++) {
    doc.setLineWidth((i % 3 === 0 ? SUDOKU_BOX_LINE : SUDOKU_THIN_LINE) * Math.max(scale, 0.6));
    doc.line(left + i * cell, top, left + i * cell, top + size);
    doc.line(left, top + i * cell, left + size, top + i * cell);
  }
  doc.setLineWidth(SUDOKU_BOX_LINE * Math.max(scale, 0.6));
  doc.rect(left, top, size, size);
}

/** Ein Block aus Zeilen, der nicht über eine Seite hinweg getrennt wird. */
type ClueBlock = { text: string; number?: string; bold?: boolean }[];

/**
 * Titel, Gitter, Lösungswort und darunter die Fragen in zwei Spalten. Reicht der Platz nicht,
 * gehen die Fragen auf Fortsetzungsseiten weiter.
 */
function drawCrosswordPuzzle(doc: jsPDF, puzzle: CrosswordPuzzle, nextPage: () => void): void {
  setFont(doc, TITLE_FONT, 'bold');
  const titleLines: string[] = doc.splitTextToSize(toPrintable(puzzle.title), CONTENT_WIDTH);
  drawTitle(doc, titleLines);
  const gridTop =
    MARGIN.top + capHeight(TITLE_FONT) + (titleLines.length - 1) * lineHeight(TITLE_FONT) + 5;
  drawCrosswordGrid(doc, puzzle, MARGIN.left, gridTop, CROSSWORD_CELL, false);

  let bottom = gridTop + puzzle.grid.length * CROSSWORD_CELL;
  const solution = puzzle.solutionWord;
  if (solution) {
    const headingY = bottom + 6 + capHeight(HEADING_FONT);
    drawHeading(doc, 'Lösungswort', headingY);
    const top = headingY + 3;
    solution.word.split('').forEach((_, i) => {
      const left = MARGIN.left + i * CROSSWORD_CELL;
      doc.setLineWidth(0.3);
      doc.rect(left, top, CROSSWORD_CELL, CROSSWORD_CELL);
      drawCircleIndex(doc, left, top, CROSSWORD_CELL, i + 1);
    });
    bottom = top + CROSSWORD_CELL;
  }

  // Grundlinie der ersten Zeile je Spalte, 1,5 mm bleiben für Unterlängen.
  const firstTop = bottom + 8 + capHeight(HEADING_FONT);
  const continuedTop = MARGIN.top + capHeight(HEADING_FONT) + WORD_LINE + 1;
  const rowsFrom = (top: number) => Math.floor((CONTENT_BOTTOM - 1.5 - top) / WORD_LINE) + 1;
  const columns = crosswordClues(puzzle).map((group) =>
    paginateBlocks(clueBlocks(doc, group.heading, group.clues), [
      rowsFrom(firstTop),
      rowsFrom(continuedTop),
    ]),
  );
  const pages = Math.max(...columns.map((c) => c.length));
  for (let p = 0; p < pages; p++) {
    let top = firstTop;
    if (p > 0) {
      nextPage();
      drawHeading(doc, 'Fragen (Fortsetzung)', MARGIN.top + capHeight(HEADING_FONT));
      top = continuedTop;
    }
    columns.forEach((column, c) => {
      const left = MARGIN.left + c * (CLUE_COLUMN + CLUE_GAP);
      (column[p] ?? []).forEach((line, row) => {
        const y = top + row * WORD_LINE;
        if (line.bold) {
          setFont(doc, HEADING_FONT, 'bold');
          doc.text(line.text, left, y);
          return;
        }
        setFont(doc, WORD_FONT, 'bold');
        if (line.number) doc.text(line.number, left, y);
        setFont(doc, WORD_FONT);
        doc.text(line.text, left + CLUE_NUMBER_WIDTH, y);
      });
    });
  }
}

function clueBlocks(
  doc: jsPDF,
  heading: string,
  clues: readonly { number: number; text: string }[],
): ClueBlock[] {
  setFont(doc, WORD_FONT);
  return [
    [{ text: heading, bold: true }],
    ...clues.map(({ number, text }) => {
      const lines: string[] = doc.splitTextToSize(
        toPrintable(text),
        CLUE_COLUMN - CLUE_NUMBER_WIDTH,
      );
      return lines.map((line, i) => ({ text: line, number: i === 0 ? String(number) : undefined }));
    }),
  ];
}

/** Verteilt Blöcke auf Seiten. `rowsPerPage` gilt wie bei `layoutWords`. */
function paginateBlocks(blocks: readonly ClueBlock[], rowsPerPage: readonly number[]): ClueBlock[] {
  const pages: ClueBlock[] = [[]];
  for (const block of blocks) {
    const capacity = rowsPerPage[Math.min(pages.length - 1, rowsPerPage.length - 1)];
    if (pages[pages.length - 1].length + block.length > capacity) pages.push([]);
    pages[pages.length - 1].push(...block);
  }
  return pages;
}

/** Felder mit Rahmen, Nummern und Kreisen fürs Lösungswort. Mit Lösung stehen die Buchstaben drin. */
function drawCrosswordGrid(
  doc: jsPDF,
  { grid, entries, solutionWord }: CrosswordPuzzle,
  left: number,
  top: number,
  cell: number,
  withSolution: boolean,
): void {
  const at = (c: { x: number; y: number }) => `${c.x},${c.y}`;
  const numbers = new Map(entries.map((e) => [at(e.cells[0]), e.number]));
  const solution = new Map((solutionWord?.cells ?? []).map((c, i) => [at(c), i + 1]));
  const font = cell * 1.6;

  doc.setLineWidth(0.3);
  grid.forEach((row, y) =>
    row.forEach((letter, x) => {
      if (!letter) return;
      const cellLeft = left + x * cell;
      const cellTop = top + y * cell;
      const index = solution.get(at({ x, y }));
      if (withSolution) {
        if (index) {
          doc.setFillColor(210, 210, 210);
          doc.rect(cellLeft, cellTop, cell, cell, 'F');
        }
        setFont(doc, font, 'bold');
        doc.text(letter, cellLeft + cell / 2, cellTop + cell / 2 + capHeight(font) / 2, {
          align: 'center',
        });
      } else {
        const number = numbers.get(at({ x, y }));
        if (number) {
          setFont(doc, CROSSWORD_NUMBER_FONT);
          doc.text(
            String(number),
            cellLeft + 0.7,
            cellTop + 0.7 + capHeight(CROSSWORD_NUMBER_FONT),
          );
        }
        if (index) drawCircleIndex(doc, cellLeft, cellTop, cell, index);
      }
      doc.setLineWidth(0.3);
      doc.rect(cellLeft, cellTop, cell, cell);
    }),
  );
}

/** Kleiner Kreis unten rechts im Feld mit der Stelle im Lösungswort. */
function drawCircleIndex(doc: jsPDF, left: number, top: number, cell: number, index: number): void {
  const x = left + cell - CROSSWORD_CIRCLE - 0.6;
  const y = top + cell - CROSSWORD_CIRCLE - 0.6;
  doc.setLineWidth(0.2);
  doc.circle(x, y, CROSSWORD_CIRCLE, 'S');
  setFont(doc, 6);
  doc.text(String(index), x, y + capHeight(6) / 2, { align: 'center' });
}

function drawSolution(
  doc: jsPDF,
  puzzle: SearchPuzzle | SudokuPuzzle | CrosswordPuzzle,
  page: number,
  slot: number,
): void {
  const left = slot % 2 === 0 ? MARGIN.left : PAGE.width - MARGIN.right - SOLUTION_WIDTH;
  const slotHeight = (CONTENT_BOTTOM - MARGIN.top) / 2;
  const top = MARGIN.top + Math.floor(slot / 2) * slotHeight;

  setFont(doc, SOLUTION_CAPTION_FONT, 'bold');
  const caption = `${toPrintable(puzzle.title)}, Seite ${page}`;
  const lines: string[] = doc.splitTextToSize(caption, SOLUTION_WIDTH);
  lines.forEach((line, i) =>
    doc.text(
      line,
      left,
      top + capHeight(SOLUTION_CAPTION_FONT) + i * lineHeight(SOLUTION_CAPTION_FONT),
    ),
  );
  const gridTop = top + lines.length * lineHeight(SOLUTION_CAPTION_FONT) + 2;
  if (puzzle.type === 'sudoku') {
    drawSudokuGrid(doc, puzzle, left, gridTop, 8, true);
    return;
  }
  if (puzzle.type === 'crossword') {
    const columns = puzzle.grid[0].length;
    const cell = Math.min(SOLUTION_WIDTH / columns, CROSSWORD_CELL);
    drawCrosswordGrid(doc, puzzle, left, gridTop, cell, true);
    if (puzzle.solutionWord) {
      setFont(doc, SOLUTION_CAPTION_FONT);
      const y = gridTop + puzzle.grid.length * cell + 5 + capHeight(SOLUTION_CAPTION_FONT);
      doc.text(`Lösungswort: ${puzzle.solutionWord.word}`, left, y);
    }
    return;
  }
  const cell = Math.min(SOLUTION_WIDTH / puzzle.grid[0].length, cellSize(puzzle));
  drawGrid(doc, puzzle, left, gridTop, cell, true);
}
