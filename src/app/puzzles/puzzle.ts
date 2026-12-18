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

export type Puzzle = SearchPuzzle | DotGridPuzzle | SudokuPuzzle;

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
