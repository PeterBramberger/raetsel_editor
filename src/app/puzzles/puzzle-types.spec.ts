import { createDotGrid, DOT_GRID_LEVELS } from './dot-grid';
import { createNumberSearch, findAll, NUMBER_SEARCH_SIZES, NumberSettings } from './number-search';
import { overlaps } from './select-words';

const numbers = (settings: Partial<NumberSettings> = {}): NumberSettings => ({
  type: 'number-search',
  minLength: 2,
  maxLength: 4,
  count: 10,
  size: 10,
  ...settings,
});

describe('createNumberSearch', () => {
  it.each(NUMBER_SEARCH_SIZES)(
    'ergibt bei $size×$size mit 100 Startwerten eindeutige Rätsel in höchstens einer Sekunde',
    ({ size, count }) => {
      for (let seed = 0; seed < 100; seed++) {
        const start = performance.now();
        const puzzle = createNumberSearch(numbers({ size, count }), 'Zahlensuche', seed)!;
        expect(performance.now() - start).toBeLessThan(1000);
        expect(puzzle.placements).toHaveLength(count);
        for (const { text, cells } of puzzle.placements) {
          expect(findAll(puzzle.grid, text), `${seed}: ${text}`).toEqual([cells]);
        }
      }
    },
    60_000,
  );

  it('meidet führende Nullen, Spiegelzahlen und ineinander steckende Zahlen', () => {
    for (let seed = 0; seed < 50; seed++) {
      const texts = createNumberSearch(numbers(), '', seed)!.placements.map((p) => p.text);
      texts.forEach((a, i) => {
        expect(a).toMatch(/^[1-9]\d{1,3}$/);
        expect([...a].reverse().join('')).not.toBe(a);
        texts.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false));
      });
    }
  });

  it('schafft die längsten Zahlen auch im kleinsten Gitter', () => {
    const settings = numbers({ minLength: 6, maxLength: 6, size: 6, count: 5 });
    expect(createNumberSearch(settings, '', 1)).not.toBeNull();
  });

  it('endet bei unmöglichen Einstellungen ohne Rätsel', () => {
    expect(createNumberSearch(numbers({ maxLength: 2, count: 30 }), '', 1)).toBeNull();
    expect(createNumberSearch(numbers({ size: 6, count: 30 }), '', 1)).toBeNull();
  });

  it('ist reproduzierbar', () => {
    expect(createNumberSearch(numbers(), '', 3)).toEqual(createNumberSearch(numbers(), '', 3));
    expect(createNumberSearch(numbers(), '', 3)!.grid).not.toEqual(
      createNumberSearch(numbers(), '', 4)!.grid,
    );
  });
});

describe('createDotGrid', () => {
  const create = (points: number, lines: number, seed: number) =>
    createDotGrid({ type: 'dot-grid', columns: points, rows: points, lines }, 'Punkteraster', seed);

  it.each(DOT_GRID_LEVELS)('$label: zusammenhängend, gerade, ausgedehnt', ({ points, lines }) => {
    for (let seed = 0; seed < 200; seed++) {
      const { edges } = create(points, lines, seed);
      const key = (cell: { x: number; y: number }) => `${cell.x},${cell.y}`;
      expect(new Set(edges.map((edge) => edge.map(key).sort().join('-'))).size).toBe(lines);

      const cells = edges.flat();
      expect(cells.every(({ x, y }) => x >= 0 && y >= 0 && x < points && y < points)).toBe(true);
      expect(edges.every(([a, b]) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1)).toBe(true);

      const reached = new Set([key(cells[0])]);
      for (let i = 0; i < lines; i++) {
        for (const [a, b] of edges) {
          if (reached.has(key(a)) || reached.has(key(b))) reached.add(key(a)).add(key(b));
        }
      }
      expect(reached).toEqual(new Set(cells.map(key)));

      for (const axis of ['x', 'y'] as const) {
        const values = cells.map((cell) => cell[axis]);
        expect(Math.max(...values) - Math.min(...values)).toBeGreaterThanOrEqual((points - 1) / 2);
      }
    }
  });

  it('ist reproduzierbar', () => {
    expect(create(7, 14, 1)).toEqual(create(7, 14, 1));
    expect(create(7, 14, 1).edges).not.toEqual(create(7, 14, 2).edges);
  });
});
