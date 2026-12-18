import { createCrossword, CrosswordSettings } from './crossword';
import { createDotGrid, DotGridSettings } from './dot-grid';
import { createNumberSearch, NumberSettings } from './number-search';
import { Puzzle } from './puzzle';
import { createSudoku, SudokuSettings } from './sudoku';
import { createWordSearch, SearchSettings } from './word-search';

export type PuzzleSettings =
  SearchSettings | NumberSettings | DotGridSettings | SudokuSettings | CrosswordSettings;

export interface PuzzleResult {
  /** `null`, wenn die Einstellungen kein Rätsel zulassen. */
  puzzle: Puzzle | null;
  /** Nur bei der Wörtersuche: Wörter ohne Platz im Gitter. */
  unplaced: string[];
  /** Nur bei der Wörtersuche: So viele Wörter fehlen, weil sich die übrigen überschneiden. */
  missing: number;
}

export function createPuzzle(settings: PuzzleSettings, title: string, seed: number): PuzzleResult {
  switch (settings.type) {
    case 'word-search':
      return createWordSearch(settings, title, seed);
    case 'number-search':
      return { puzzle: createNumberSearch(settings, title, seed), unplaced: [], missing: 0 };
    case 'dot-grid':
      return { puzzle: createDotGrid(settings, title, seed), unplaced: [], missing: 0 };
    case 'sudoku':
      return { puzzle: createSudoku(settings, title, seed), unplaced: [], missing: 0 };
    case 'crossword':
      return { puzzle: createCrossword(settings, title, seed), unplaced: [], missing: 0 };
  }
}

/** Kurzbeschreibung für die Zeile im Heft. */
export function describePuzzle(puzzle: Puzzle): string {
  if (puzzle.type === 'dot-grid') {
    return `${puzzle.columns}×${puzzle.rows} Punkte, ${puzzle.edges.length} Linien`;
  }
  if (puzzle.type === 'sudoku') {
    const empty = puzzle.givens.flat().filter((digit) => digit === null).length;
    return `9×9, ${empty} freie Felder`;
  }
  if (puzzle.type === 'crossword') {
    const size = `${puzzle.grid[0].length}×${puzzle.grid.length}`;
    const solution = puzzle.solutionWord ? ', mit Lösungswort' : '';
    return `${size}, ${puzzle.entries.length} Fragen${solution}`;
  }
  const entries = puzzle.type === 'word-search' ? 'Wörter' : 'Zahlen';
  return `${puzzle.grid[0].length}×${puzzle.grid.length}, ${puzzle.placements.length} ${entries}`;
}
