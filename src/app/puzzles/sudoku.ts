import { SudokuPuzzle } from './puzzle';
import { createRandom, Random, shuffle } from './random';

export interface SudokuSettings {
  type: 'sudoku';
  /** Anzahl der leeren Felder, mehr heißt schwieriger. */
  emptyCells: number;
}

export const SUDOKU_LEVELS = [
  { label: 'Sehr leicht', emptyCells: 36 },
  { label: 'Leicht', emptyCells: 42 },
  { label: 'Mittel', emptyCells: 48 },
  { label: 'Schwer', emptyCells: 52 },
  { label: 'Sehr schwer', emptyCells: 56 },
] as const;

export const SUDOKU_RULE =
  'Trage die Ziffern 1 bis 9 so ein, dass jede in jeder Zeile, jeder Spalte und jedem Block genau einmal vorkommt.';

const SIZE = 9;
const CELLS = SIZE * SIZE;
const ALL_DIGITS = 0b1111111110; // Bit n steht für die Ziffer n
const MAX_ATTEMPTS = 100;

/** Zeile, Spalte und Block jedes Feldes, einmal berechnet. */
const ROW = Array.from({ length: CELLS }, (_, i) => Math.floor(i / SIZE));
const COLUMN = Array.from({ length: CELLS }, (_, i) => i % SIZE);
const BOX = Array.from(
  { length: CELLS },
  (_, i) => Math.floor(ROW[i] / 3) * 3 + Math.floor(COLUMN[i] / 3),
);

/** `null`, wenn sich in der begrenzten Zahl an Versuchen kein Sudoku ergibt. */
export function createSudoku(
  settings: SudokuSettings,
  title: string,
  seed: number,
): SudokuPuzzle | null {
  const random = createRandom(seed);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const solution = fillGrid(random);
    const givens = removeDigits(solution, settings.emptyCells, random);
    if (givens) {
      return {
        type: 'sudoku',
        id: `sudoku-${seed}`,
        title,
        seed,
        givens: toRows(givens).map((row) => row.map((digit) => digit || null)),
        solution: toRows(solution),
      };
    }
  }
  return null;
}

/** Zahl der Lösungen, höchstens `limit`. Leere Felder sind 0. */
export function countSolutions(cells: readonly number[], limit = 2): number {
  const grid = [...cells];
  const rows = new Array<number>(SIZE).fill(0);
  const columns = new Array<number>(SIZE).fill(0);
  const boxes = new Array<number>(SIZE).fill(0);
  for (let i = 0; i < CELLS; i++) {
    const bit = grid[i] ? 1 << grid[i] : 0;
    if (rows[ROW[i]] & bit || columns[COLUMN[i]] & bit || boxes[BOX[i]] & bit) return 0;
    rows[ROW[i]] |= bit;
    columns[COLUMN[i]] |= bit;
    boxes[BOX[i]] |= bit;
  }

  let found = 0;
  const search = (): void => {
    // Das leere Feld mit den wenigsten Möglichkeiten zuerst, das hält den Suchbaum klein.
    let best = -1;
    let bestOptions = 0;
    let bestCount = 10;
    for (let i = 0; i < CELLS; i++) {
      if (grid[i]) continue;
      const options = ALL_DIGITS & ~(rows[ROW[i]] | columns[COLUMN[i]] | boxes[BOX[i]]);
      const count = bitCount(options);
      if (count < bestCount) {
        best = i;
        bestOptions = options;
        bestCount = count;
        if (count <= 1) break;
      }
    }
    if (best === -1) {
      found++;
      return;
    }
    for (let digit = 1; digit <= SIZE && found < limit; digit++) {
      const bit = 1 << digit;
      if (!(bestOptions & bit)) continue;
      grid[best] = digit;
      rows[ROW[best]] |= bit;
      columns[COLUMN[best]] |= bit;
      boxes[BOX[best]] |= bit;
      search();
      grid[best] = 0;
      rows[ROW[best]] &= ~bit;
      columns[COLUMN[best]] &= ~bit;
      boxes[BOX[best]] &= ~bit;
    }
  };
  search();
  return found;
}

/** Füllt ein leeres Gitter per Backtracking, die Ziffern in zufälliger Reihenfolge. */
function fillGrid(random: Random): number[] {
  const grid = new Array<number>(CELLS).fill(0);
  const fill = (i: number): boolean => {
    if (i === CELLS) return true;
    for (const digit of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)) {
      if (fits(grid, i, digit)) {
        grid[i] = digit;
        if (fill(i + 1)) return true;
      }
    }
    grid[i] = 0;
    return false;
  };
  fill(0);
  return grid;
}

function fits(grid: readonly number[], index: number, digit: number): boolean {
  for (let i = 0; i < index; i++) {
    if (
      grid[i] === digit &&
      (ROW[i] === ROW[index] || COLUMN[i] === COLUMN[index] || BOX[i] === BOX[index])
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Leert Feld und Spiegelfeld paarweise, solange die Lösung eindeutig bleibt. `null`, wenn die
 * gewünschte Zahl leerer Felder so nicht erreichbar ist.
 */
function removeDigits(
  solution: readonly number[],
  emptyCells: number,
  random: Random,
): number[] | null {
  const grid = [...solution];
  const center = (CELLS - 1) / 2;
  // Die Mitte ist ihr eigenes Spiegelfeld. Nur sie macht eine ungerade Zahl leerer Felder möglich.
  const pairs = shuffle(
    Array.from({ length: center + 1 }, (_, i) => (i === center ? [center] : [i, CELLS - 1 - i])),
    random,
  );
  let empty = 0;
  for (const pair of pairs) {
    if (empty === emptyCells) break;
    // Die Mitte wird nur bei ungerader Zielzahl geleert, sonst bliebe am Ende ein Feld übrig.
    if (pair.length === 1 ? (emptyCells - empty) % 2 === 0 : empty + 2 > emptyCells) continue;
    for (const i of pair) grid[i] = 0;
    if (countSolutions(grid) === 1) {
      empty += pair.length;
    } else {
      for (const i of pair) grid[i] = solution[i];
    }
  }
  return empty === emptyCells ? grid : null;
}

function toRows(cells: readonly number[]): number[][] {
  return Array.from({ length: SIZE }, (_, y) => cells.slice(y * SIZE, (y + 1) * SIZE));
}

function bitCount(value: number): number {
  let count = 0;
  for (let v = value; v; v &= v - 1) count++;
  return count;
}
