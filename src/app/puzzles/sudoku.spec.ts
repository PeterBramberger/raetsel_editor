import { countSolutions, createSudoku, SUDOKU_LEVELS } from './sudoku';

const create = (emptyCells: number, seed: number) =>
  createSudoku({ type: 'sudoku', emptyCells }, 'Sudoku', seed);

describe('createSudoku', () => {
  it.each(SUDOKU_LEVELS)(
    '$label: 100 Startwerte ergeben gültige, eindeutige Sudokus in höchstens einer Sekunde',
    ({ emptyCells }) => {
      for (let seed = 0; seed < 100; seed++) {
        const start = performance.now();
        const puzzle = create(emptyCells, seed)!;
        expect(performance.now() - start).toBeLessThan(1000);
        expect(puzzle, `Startwert ${seed}`).not.toBeNull();
        const { givens, solution } = puzzle;

        // Lösung: jede Ziffer einmal pro Zeile, Spalte und Block
        const units = Array.from({ length: 9 }, (_, i) => [
          solution[i],
          solution.map((row) => row[i]),
          solution.flatMap((row, y) =>
            Math.floor(y / 3) === Math.floor(i / 3) ? row.slice((i % 3) * 3, (i % 3) * 3 + 3) : [],
          ),
        ]).flat();
        for (const unit of units) expect([...unit].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

        // Vorgaben passen zur Lösung, sind punktsymmetrisch und so viele wie eingestellt fehlen
        givens.forEach((row, y) =>
          row.forEach((given, x) => {
            if (given !== null) expect(given).toBe(solution[y][x]);
            expect(given === null).toBe(givens[8 - y][8 - x] === null);
          }),
        );
        expect(givens.flat().filter((d) => d === null)).toHaveLength(emptyCells);
        expect(countSolutions(givens.flat().map((d) => d ?? 0))).toBe(1);
      }
    },
    60_000,
  );

  it('zählt Lösungen richtig', () => {
    const solution = create(36, 1)!.solution.flat();
    expect(countSolutions(solution)).toBe(1);
    expect(countSolutions(new Array(81).fill(0))).toBe(2);
    expect(countSolutions([1, 1, ...new Array(79).fill(0)])).toBe(0);
  });

  it('ist reproduzierbar', () => {
    expect(create(48, 3)).toEqual(create(48, 3));
    expect(create(48, 3)!.givens).not.toEqual(create(48, 4)!.givens);
  });
});
