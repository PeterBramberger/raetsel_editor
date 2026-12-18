import cluepools from '../../../public/data/cluepools.json';
import {
  createCrossword,
  CROSSWORD_COUNT,
  CROSSWORD_MAX_SIZE,
  CrosswordSettings,
} from './crossword';
import { toGridText } from './grid-text';
import { Cell, CrosswordPuzzle } from './puzzle';

const settings = (overrides: Partial<CrosswordSettings> = {}): CrosswordSettings => ({
  type: 'crossword',
  entries: cluepools.pools[0].entries,
  count: CROSSWORD_COUNT.default,
  withSolutionWord: true,
  ...overrides,
});

const at = (c: Cell) => `${c.x},${c.y}`;

/** Anfänge aller waagerechten und senkrechten Buchstabenreihen aus mindestens zwei Feldern. */
function runs(grid: CrosswordPuzzle['grid']): string[] {
  const found: string[] = [];
  const letter = (x: number, y: number) => grid[y]?.[x] ?? null;
  grid.forEach((row, y) =>
    row.forEach((_, x) => {
      if (!letter(x, y)) return;
      if (!letter(x - 1, y) && letter(x + 1, y)) found.push(`across ${x},${y}`);
      if (!letter(x, y - 1) && letter(x, y + 1)) found.push(`down ${x},${y}`);
    }),
  );
  return found.sort();
}

function expectValid(puzzle: CrosswordPuzzle, count: number) {
  const { grid, entries } = puzzle;
  expect(entries).toHaveLength(count);
  expect(grid.length).toBeLessThanOrEqual(CROSSWORD_MAX_SIZE);
  expect(grid[0].length).toBeLessThanOrEqual(CROSSWORD_MAX_SIZE);

  // Jede Antwort steht an ihren Feldern, Kreuzungen tragen damit denselben Buchstaben.
  for (const entry of entries) {
    expect(entry.cells.map((c) => grid[c.y][c.x]).join('')).toBe(toGridText(entry.answer));
  }
  // Jede Buchstabenreihe ist eine Antwort, und jedes Feld gehört zu einer.
  expect(runs(grid)).toEqual(entries.map((e) => `${e.direction} ${at(e.cells[0])}`).sort());
  const used = new Set(entries.flatMap((e) => e.cells.map(at)));
  grid.forEach((row, y) =>
    row.forEach((letter, x) => expect(letter === null).toBe(!used.has(`${x},${y}`))),
  );
  // Zusammenhängend: von der ersten Antwort aus über Kreuzungen erreichbar.
  const reached = new Set([0]);
  for (let round = 0; round < entries.length; round++) {
    entries.forEach((e, i) => {
      const cells = new Set(e.cells.map(at));
      if ([...reached].some((r) => entries[r].cells.some((c) => cells.has(at(c))))) reached.add(i);
    });
  }
  expect(reached.size).toBe(entries.length);
  // Nummern steigen zeilenweise und stehen an den Anfangsfeldern.
  const order = (c: Cell) => c.y * 100 + c.x;
  const starts = [...new Set(entries.map((e) => order(e.cells[0])))].sort((a, b) => a - b);
  for (const e of entries) expect(e.number).toBe(starts.indexOf(order(e.cells[0])) + 1);
}

describe('createCrossword', () => {
  it.each(cluepools.pools.map((pool) => [pool.name, pool.entries] as const))(
    '„%s“: 100 Startwerte ergeben gültige Rätsel mit Lösungswort in höchstens einer Sekunde',
    (_, entries) => {
      for (let seed = 0; seed < 100; seed++) {
        const start = performance.now();
        const puzzle = createCrossword(settings({ entries }), 'Test', seed)!;
        expect(performance.now() - start).toBeLessThan(1000);
        expect(puzzle, `Startwert ${seed}`).not.toBeNull();
        expectValid(puzzle, CROSSWORD_COUNT.default);

        const solution = puzzle.solutionWord!;
        expect(solution, `Startwert ${seed}`).not.toBeNull();
        expect(solution.cells.map((c) => puzzle.grid[c.y][c.x]).join('')).toBe(solution.word);
        expect(new Set(solution.cells.map(at)).size).toBe(solution.word.length);
        expect(puzzle.entries.map((e) => toGridText(e.answer))).not.toContain(solution.word);
        expect(entries.map((e) => toGridText(e.answer))).toContain(solution.word);
      }
    },
    60_000,
  );

  // Bis zu 0,3 s je Rätsel: Auf langsameren Rechnern wie bei GitHub reichen 5 s nicht.
  it.each([CROSSWORD_COUNT.min, CROSSWORD_COUNT.max])(
    'schafft %i Antworten',
    (count) => {
      for (let seed = 0; seed < 20; seed++) {
        expectValid(createCrossword(settings({ count }), '', seed)!, count);
      }
    },
    60_000,
  );

  it('lässt das Lösungswort weg, wenn es ausgeschaltet ist', () => {
    expect(createCrossword(settings({ withSolutionWord: false }), '', 1)!.solutionWord).toBeNull();
  });

  it('endet bei zu kleinem oder unpassendem Pool ohne Rätsel', () => {
    const entries = cluepools.pools[0].entries.slice(0, 5);
    expect(createCrossword(settings({ entries, count: 8 }), '', 1)).toBeNull();
    const unrelated = ['Xxx', 'Yyy', 'Zzz', 'Qqq', 'Www', 'Vvv', 'Ooo', 'Ppp'].map((answer) => ({
      answer,
      clue: 'Frage',
    }));
    expect(createCrossword(settings({ entries: unrelated, count: 8 }), '', 1)).toBeNull();
  });

  it('ist reproduzierbar', () => {
    expect(createCrossword(settings(), 'T', 5)).toEqual(createCrossword(settings(), 'T', 5));
    expect(createCrossword(settings(), 'T', 5)!.grid).not.toEqual(
      createCrossword(settings(), 'T', 6)!.grid,
    );
  });
});
