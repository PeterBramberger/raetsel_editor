export interface Cell {
  x: number;
  y: number;
}

export interface Placement {
  /** Normale Schreibweise, nicht die Großbuchstaben aus dem Gitter. */
  text: string;
  cells: Cell[];
}

export interface SearchPuzzle {
  type: 'word-search' | 'number-search';
  id: string;
  title: string;
  seed: number;
  /** Zeilenweise: `grid[y][x]`. */
  grid: string[][];
  /** Die Lösung. */
  placements: Placement[];
}

export interface DotGridPuzzle {
  type: 'dot-grid';
  id: string;
  title: string;
  seed: number;
  columns: number;
  rows: number;
  /** Die Figur, zugleich die Lösung. */
  edges: [Cell, Cell][];
}

export interface SudokuPuzzle {
  type: 'sudoku';
  id: string;
  title: string;
  seed: number;
  /** Zeilenweise: `givens[y][x]`, `null` heißt leeres Feld. */
  givens: (number | null)[][];
  /** Die Lösung, vollständig ausgefüllt. */
  solution: number[][];
}

/** Eine Antwort mit ihrer Frage, wie sie in einem Fragenpool steht. */
export interface ClueEntry {
  /** Normale Schreibweise ohne Umlaute, zum Beispiel „Bruecke“. */
  answer: string;
  clue: string;
}

export interface CrosswordEntry extends ClueEntry {
  number: number;
  direction: 'across' | 'down';
  cells: Cell[];
}

export interface CrosswordPuzzle {
  type: 'crossword';
  id: string;
  title: string;
  seed: number;
  /** Zeilenweise: `grid[y][x]`, Großbuchstabe der Lösung oder `null` für ein freies Feld. */
  grid: (string | null)[][];
  /** Nach Nummer sortiert, bei gleicher Nummer erst waagerecht. */
  entries: CrosswordEntry[];
  /** `null`, wenn ausgeschaltet oder kein Wort gepasst hat. */
  solutionWord: { word: string; cells: Cell[] } | null;
}

export type Puzzle = SearchPuzzle | DotGridPuzzle | SudokuPuzzle | CrosswordPuzzle;

/** Alle Zellen der Lösung als Schlüssel `zeile * spalten + spalte`. */
export function solutionCells(puzzle: SearchPuzzle): Set<number> {
  const columns = puzzle.grid[0].length;
  return new Set(puzzle.placements.flatMap((p) => p.cells.map((c) => c.y * columns + c.x)));
}

/**
 * Kantenlänge einer Zelle in mm, in der Vorschau wie im Druck. Zahlengitter sind klein und werden
 * deshalb größer gedruckt.
 */
export function cellSize(puzzle: SearchPuzzle): number {
  return puzzle.type === 'number-search' ? 12 : 6.4;
}

export function solutionHeading(puzzle: SearchPuzzle): string {
  return puzzle.type === 'number-search' ? 'Lösungszahlen' : 'Lösungswörter';
}

/** Spalten für die Lösungswörter unter dem Gitter. */
export function wordColumns(puzzle: SearchPuzzle): number {
  return puzzle.grid[0].length >= 25 ? 3 : 2;
}
