import { Cell, SearchPuzzle, solutionCells } from './puzzle';
import { createRandom, Random, randomInt } from './random';
import { DIRECTIONS, generateSearch } from './search-generator';
import { overlaps } from './select-words';

export interface NumberSettings {
  type: 'number-search';
  minLength: number;
  maxLength: number;
  count: number;
  size: number;
}

export const NUMBER_SEARCH_SIZES = [
  { label: 'Klein', size: 6, count: 5 },
  { label: 'Mittel', size: 8, count: 8 },
  { label: 'Groß', size: 10, count: 10 },
] as const;

/** Die längste Zahl passt damit auch ins kleinste Gitter. */
export const NUMBER_LENGTH = { min: 2, max: 6, defaultMin: 2, defaultMax: 4 } as const;

const DIGITS = '0123456789';
const MAX_ATTEMPTS = 200;
const MAX_DRAWS = 2000;
const MAX_REPAIRS = 50;

/** Liefert `null`, wenn sich mit diesen Einstellungen kein eindeutiges Rätsel findet. */
export function createNumberSearch(
  settings: NumberSettings,
  title: string,
  seed: number,
): SearchPuzzle | null {
  const random = createRandom(seed);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const numbers = drawNumbers(settings, random);
    if (!numbers) continue;
    const { puzzle, unplaced } = generateSearch({
      type: 'number-search',
      title,
      words: numbers,
      columns: settings.size,
      rows: settings.size,
      alphabet: DIGITS,
      seed: randomInt(random, 2 ** 32),
      maxAttempts: 3,
    });
    if (unplaced.length === 0 && removeDuplicates(puzzle, random)) {
      return { ...puzzle, id: `number-search-${seed}`, seed };
    }
  }
  return null;
}

/** Zahlen ohne führende Null, von denen keine in einer anderen steckt oder rückwärts gleich ist. */
function drawNumbers({ minLength, maxLength, count }: NumberSettings, random: Random) {
  const numbers: string[] = [];
  for (let draw = 0; draw < MAX_DRAWS && numbers.length < count; draw++) {
    const length = minLength + randomInt(random, maxLength - minLength + 1);
    let number = String(1 + randomInt(random, 9));
    while (number.length < length) number += randomInt(random, 10);
    const reversed = [...number].reverse().join('');
    if (number !== reversed && !numbers.some((other) => overlaps(other, number))) {
      numbers.push(number);
    }
  }
  return numbers.length === count ? numbers : null;
}

/** Alle Stellen, an denen `text` in einer der acht Richtungen steht. */
export function findAll(grid: readonly (readonly string[])[], text: string): Cell[][] {
  const found: Cell[][] = [];
  grid.forEach((row, y) =>
    row.forEach((_, x) => {
      for (const [dx, dy] of DIRECTIONS) {
        if ([...text].every((char, i) => grid[y + dy * i]?.[x + dx * i] === char)) {
          found.push(Array.from(text, (_, i) => ({ x: x + dx * i, y: y + dy * i })));
        }
      }
    }),
  );
  return found;
}

/**
 * Ändert Füllziffern, bis jede Zahl nur noch an ihrer Lösungsstelle steht. Liefert `false`, wenn
 * das nicht gelingt, zum Beispiel weil ein Doppelfund nur aus Ziffern anderer Zahlen besteht.
 */
function removeDuplicates(puzzle: SearchPuzzle, random: Random): boolean {
  const { grid, placements } = puzzle;
  const fixed = solutionCells(puzzle);
  const isFiller = ({ x, y }: Cell) => !fixed.has(y * grid[0].length + x);

  const duplicates = () =>
    placements.flatMap(({ text, cells }) =>
      findAll(grid, text).filter(
        (found) =>
          found[0].x !== cells[0].x ||
          found[0].y !== cells[0].y ||
          found[1].x !== cells[1].x ||
          found[1].y !== cells[1].y,
      ),
    );

  for (let repair = 0; repair < MAX_REPAIRS; repair++) {
    const found = duplicates();
    if (found.length === 0) return true;
    for (const cells of found) {
      const fillers = cells.filter(isFiller);
      if (fillers.length === 0) return false;
      const { x, y } = fillers[randomInt(random, fillers.length)];
      grid[y][x] = bestDigit(puzzle, x, y, random);
    }
  }
  return duplicates().length === 0;
}

/** Die Ziffer, mit der durch diese Zelle die wenigsten gesuchten Zahlen laufen. */
function bestDigit({ grid, placements }: SearchPuzzle, x: number, y: number, random: Random) {
  let best: string[] = [];
  let fewest = Infinity;
  for (const digit of DIGITS) {
    let hits = 0;
    for (const { text } of placements) {
      for (const [dx, dy] of DIRECTIONS) {
        for (let at = 0; at < text.length; at++) {
          const matches = [...text].every((char, i) => {
            if (i === at) return char === digit;
            return grid[y + dy * (i - at)]?.[x + dx * (i - at)] === char;
          });
          if (matches) hits++;
        }
      }
    }
    if (hits < fewest) {
      fewest = hits;
      best = [];
    }
    if (hits === fewest) best.push(digit);
  }
  return best[randomInt(random, best.length)];
}
