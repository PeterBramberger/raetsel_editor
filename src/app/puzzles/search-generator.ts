import { toGridText } from './grid-text';
import { Cell, SearchPuzzle } from './puzzle';
import { createRandom, Random, randomInt, shuffle } from './random';

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface SearchInput {
  type: SearchPuzzle['type'];
  title: string;
  words: readonly string[];
  columns: number;
  rows: number;
  alphabet: string;
  seed: number;
  /** So oft beginnt der Generator höchstens neu, wenn nicht alles passt. */
  maxAttempts?: number;
}

export interface SearchResult {
  /** Enthält alle platzierten Wörter. */
  puzzle: SearchPuzzle;
  /** Wörter, die nicht ins Gitter passen. Leer, wenn alles passt. */
  unplaced: string[];
}

export const DIRECTIONS: readonly (readonly [dx: number, dy: number])[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

const DEFAULT_ATTEMPTS = 60;

type Grid = (string | null)[][];

interface Entry {
  index: number;
  text: string;
}

interface Attempt {
  grid: Grid;
  cells: Map<number, Cell[]>;
}

export function generateSearch(input: SearchInput): SearchResult {
  const { columns, rows, words, maxAttempts = DEFAULT_ATTEMPTS } = input;
  const random = createRandom(input.seed);

  // Was länger ist als beide Seiten, passt nie und soll keine Versuche kosten.
  const entries = words
    .map((word, index): Entry => ({ index, text: toGridText(word) }))
    .filter(({ text }) => text.length > 0 && text.length <= Math.max(columns, rows))
    .sort((a, b) => b.text.length - a.text.length);

  let best = placeAll(entries, columns, rows, random);
  for (let i = 1; i < maxAttempts && best.cells.size < entries.length; i++) {
    const attempt = placeAll(entries, columns, rows, random);
    if (attempt.cells.size > best.cells.size) best = attempt;
  }

  const fill = () => input.alphabet[randomInt(random, input.alphabet.length)];
  return {
    puzzle: {
      type: input.type,
      id: `${input.type}-${input.seed}`,
      title: input.title,
      seed: input.seed,
      grid: best.grid.map((row) => row.map((letter) => letter ?? fill())),
      placements: words.flatMap((text, index) => {
        const cells = best.cells.get(index);
        return cells ? [{ text, cells }] : [];
      }),
    },
    unplaced: words.filter((_, index) => !best.cells.has(index)),
  };
}

function placeAll(entries: Entry[], columns: number, rows: number, random: Random): Attempt {
  const grid: Grid = Array.from({ length: rows }, () => Array(columns).fill(null));
  const placed = new Map<number, Cell[]>();
  for (const { index, text } of entries) {
    const cells = findPlace(grid, text, random);
    if (!cells) continue;
    cells.forEach(({ x, y }, i) => (grid[y][x] = text[i]));
    placed.set(index, cells);
  }
  return { grid, cells: placed };
}

/** Erst die Richtung würfeln, dann die Stelle: So kommen alle Richtungen etwa gleich oft vor. */
function findPlace(grid: Grid, text: string, random: Random): Cell[] | null {
  for (const [dx, dy] of shuffle(DIRECTIONS, random)) {
    const starts: Cell[] = [];
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[0].length; x++) {
        if (fits(grid, text, x, y, dx, dy)) starts.push({ x, y });
      }
    }
    if (starts.length > 0) {
      const start = starts[randomInt(random, starts.length)];
      return Array.from(text, (_, i) => ({ x: start.x + dx * i, y: start.y + dy * i }));
    }
  }
  return null;
}

function fits(grid: Grid, text: string, x: number, y: number, dx: number, dy: number): boolean {
  const endX = x + dx * (text.length - 1);
  const endY = y + dy * (text.length - 1);
  if (endX < 0 || endX >= grid[0].length || endY < 0 || endY >= grid.length) return false;

  // Mindestens eine Zelle muss neu sein, sonst läge das Wort ganz auf anderen Wörtern.
  let usesFreeCell = false;
  for (let i = 0; i < text.length; i++) {
    const letter = grid[y + dy * i][x + dx * i];
    if (letter === null) usesFreeCell = true;
    else if (letter !== text[i]) return false;
  }
  return usesFreeCell;
}
