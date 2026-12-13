import { Cell, DotGridPuzzle } from './puzzle';
import { createRandom, Random, randomInt } from './random';

export interface DotGridSettings {
  type: 'dot-grid';
  columns: number;
  rows: number;
  lines: number;
}

export const DOT_GRID_LEVELS = [
  { label: 'Leicht', points: 5, lines: 8 },
  { label: 'Mittel', points: 7, lines: 14 },
  { label: 'Schwer', points: 9, lines: 22 },
] as const;

const MAX_ATTEMPTS = 200;

type Edge = [Cell, Cell];

export function createDotGrid(
  settings: DotGridSettings,
  title: string,
  seed: number,
): DotGridPuzzle {
  const { columns, rows } = settings;
  const random = createRandom(seed);
  // Die Figur soll mindestens über die halbe Breite und Höhe reichen und nicht in einer Ecke klumpen.
  const coverage = (edges: Edge[]) =>
    Math.min(span(edges, 'x') / (columns - 1), span(edges, 'y') / (rows - 1));

  let best = growFigure(settings, random);
  for (let i = 1; i < MAX_ATTEMPTS && coverage(best) < 0.5; i++) {
    const figure = growFigure(settings, random);
    if (coverage(figure) > coverage(best)) best = figure;
  }
  return { type: 'dot-grid', id: `dot-grid-${seed}`, title, seed, columns, rows, edges: best };
}

/** Beginnt mit einer zufälligen Linie und hängt weitere an, so bleibt alles zusammenhängend. */
function growFigure({ columns, rows, lines }: DotGridSettings, random: Random): Edge[] {
  let open: Edge[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (x + 1 < columns)
        open.push([
          { x, y },
          { x: x + 1, y },
        ]);
      if (y + 1 < rows)
        open.push([
          { x, y },
          { x, y: y + 1 },
        ]);
    }
  }
  const key = ({ x, y }: Cell) => y * columns + x;
  const reached = new Set<number>();
  const figure: Edge[] = [];
  while (figure.length < lines && open.length > 0) {
    const candidates =
      figure.length === 0
        ? open
        : open.filter(([from, to]) => reached.has(key(from)) || reached.has(key(to)));
    const next = candidates[randomInt(random, candidates.length)];
    open = open.filter((edge) => edge !== next);
    figure.push(next);
    next.forEach((cell) => reached.add(key(cell)));
  }
  return figure;
}

function span(edges: Edge[], axis: 'x' | 'y'): number {
  const values = edges.flat().map((cell) => cell[axis]);
  return Math.max(...values) - Math.min(...values);
}
