import { toGridText } from './grid-text';
import { Cell, ClueEntry, CrosswordEntry, CrosswordPuzzle } from './puzzle';
import { createRandom, Random, randomInt, shuffle } from './random';

export interface CrosswordSettings {
  type: 'crossword';
  /** Alle Einträge des Pools beim Hineinlegen, auch Ersatz und Kandidaten fürs Lösungswort. */
  entries: ClueEntry[];
  count: number;
  withSolutionWord: boolean;
}

export const CROSSWORD_COUNT = { min: 8, max: 18, default: 12 } as const;
export const CROSSWORD_MAX_SIZE = 15;
const SOLUTION_WORD = { min: 5, max: 8 } as const;
/** Mehrere gelungene Versuche, der kompakteste gewinnt. */
const GOOD_ATTEMPTS = 8;
const MAX_ATTEMPTS = 40;

type Direction = CrosswordEntry['direction'];

interface Placed {
  entry: ClueEntry;
  text: string;
  x: number;
  y: number;
  direction: Direction;
}

interface Candidate {
  x: number;
  y: number;
  direction: Direction;
  crossings: number;
  /** Fläche des Gitters nach dem Platzieren. */
  area: number;
}

const STEP: Record<Direction, Cell> = { across: { x: 1, y: 0 }, down: { x: 0, y: 1 } };
const key = (x: number, y: number) => `${x},${y}`;

/** `null`, wenn sich nicht genug Antworten kreuzen lassen. */
export function createCrossword(
  settings: CrosswordSettings,
  title: string,
  seed: number,
): CrosswordPuzzle | null {
  const usable = settings.entries.filter((e) => toGridText(e.answer).length >= 2);
  if (settings.count < 2 || usable.length < settings.count) return null;
  const random = createRandom(seed);

  let best: Layout | null = null;
  let good = 0;
  for (let attempt = 0; attempt < MAX_ATTEMPTS && good < GOOD_ATTEMPTS; attempt++) {
    const layout = tryLayout(usable, settings.count, random);
    if (!layout) continue;
    good++;
    if (!best || layout.area() < best.area()) best = layout;
  }
  if (!best) return null;

  const placed = best.normalized();
  const columns = Math.max(...placed.map((p) => end(p).x)) + 1;
  const rows = Math.max(...placed.map((p) => end(p).y)) + 1;
  const grid: (string | null)[][] = Array.from({ length: rows }, () => Array(columns).fill(null));
  for (const p of placed) cellsOf(p).forEach((c, i) => (grid[c.y][c.x] = p.text[i]));

  const entries = numberEntries(placed);
  const used = new Set(placed.map((p) => p.text));
  const solutionWord = settings.withSolutionWord
    ? chooseSolutionWord(usable, used, grid, entries, random)
    : null;
  return { type: 'crossword', id: `crossword-${seed}`, title, seed, grid, entries, solutionWord };
}

/** Antworten, die im Gitter liegen, auf einer unbegrenzten Fläche. */
class Layout {
  readonly placed: Placed[] = [];
  /** Buchstabe je Feld und die Richtungen der Antworten, die es benutzen. */
  private readonly cells = new Map<string, { letter: string; directions: Set<Direction> }>();
  private bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };

  area(): number {
    return (this.bounds.maxX - this.bounds.minX + 1) * (this.bounds.maxY - this.bounds.minY + 1);
  }

  /** Verschiebt alles so, dass das Gitter bei 0, 0 beginnt. */
  normalized(): Placed[] {
    const { minX, minY } = this.bounds;
    return this.placed.map((p) => ({ ...p, x: p.x - minX, y: p.y - minY }));
  }

  place(p: Placed): void {
    this.placed.push(p);
    cellsOf(p).forEach((c, i) => {
      const k = key(c.x, c.y);
      const cell = this.cells.get(k) ?? { letter: p.text[i], directions: new Set<Direction>() };
      cell.directions.add(p.direction);
      this.cells.set(k, cell);
    });
    this.bounds = this.boundsWith(p);
  }

  /** Alle gültigen Lagen, in denen `text` mindestens eine liegende Antwort kreuzt. */
  candidates(text: string): Candidate[] {
    const found = new Map<string, Candidate>();
    for (const [k, cell] of this.cells) {
      if (cell.directions.size !== 1) continue;
      const direction: Direction = cell.directions.has('across') ? 'down' : 'across';
      const [cx, cy] = k.split(',').map(Number);
      for (let i = 0; i < text.length; i++) {
        if (text[i] !== cell.letter) continue;
        const { x: dx, y: dy } = STEP[direction];
        const x = cx - dx * i;
        const y = cy - dy * i;
        const id = `${x},${y},${direction}`;
        if (found.has(id)) continue;
        const result = this.check(text, x, y, direction);
        if (result) found.set(id, { x, y, direction, ...result });
      }
    }
    return [...found.values()];
  }

  /** Kreuzungen und Gitterfläche danach, `null` heißt ungültig. */
  private check(
    text: string,
    x: number,
    y: number,
    direction: Direction,
  ): { crossings: number; area: number } | null {
    const { x: dx, y: dy } = STEP[direction];
    if (
      this.cells.has(key(x - dx, y - dy)) ||
      this.cells.has(key(x + dx * text.length, y + dy * text.length))
    ) {
      return null;
    }
    const b = this.boundsWith({ text, x, y, direction });
    const width = b.maxX - b.minX + 1;
    const height = b.maxY - b.minY + 1;
    if (width > CROSSWORD_MAX_SIZE || height > CROSSWORD_MAX_SIZE) return null;

    let crossings = 0;
    for (let i = 0; i < text.length; i++) {
      const cx = x + dx * i;
      const cy = y + dy * i;
      const cell = this.cells.get(key(cx, cy));
      if (cell) {
        if (cell.letter !== text[i] || cell.directions.has(direction)) return null;
        crossings++;
      } else if (this.cells.has(key(cx + dy, cy + dx)) || this.cells.has(key(cx - dy, cy - dx))) {
        // Ein Nachbar quer zur Antwort ergäbe eine ungewollte Buchstabenreihe.
        return null;
      }
    }
    return crossings > 0 ? { crossings, area: width * height } : null;
  }

  private boundsWith(p: Pick<Placed, 'text' | 'x' | 'y' | 'direction'>) {
    const last = end(p);
    return {
      minX: Math.min(this.bounds.minX, p.x),
      minY: Math.min(this.bounds.minY, p.y),
      maxX: Math.max(this.bounds.maxX, last.x),
      maxY: Math.max(this.bounds.maxY, last.y),
    };
  }
}

/**
 * Zieht Antworten, legt die längste waagerecht hin und hängt die übrigen kreuzend an. Antworten
 * ohne Platz kommen ans Ende, passen sie dann immer noch nicht, springen ungenutzte ein.
 */
function tryLayout(entries: readonly ClueEntry[], count: number, random: Random): Layout | null {
  const order = shuffle(entries, random).map((entry) => ({
    entry,
    text: toGridText(entry.answer),
  }));
  const chosen = order.slice(0, count).sort((a, b) => b.text.length - a.text.length);
  const reserve = order.slice(count);

  const layout = new Layout();
  const [first, ...rest] = chosen;
  if (first.text.length > CROSSWORD_MAX_SIZE) return null;
  layout.place({ ...first, x: 0, y: 0, direction: 'across' });

  const queue = [...rest];
  const tried = new Set<string>();
  while (queue.length > 0) {
    const next = queue.shift()!;
    const options = layout.candidates(next.text);
    if (options.length > 0) {
      // Die meisten Kreuzungen, dann das kleinste Gitter, sonst entscheidet der Zufall.
      const top = Math.max(...options.map((o) => o.crossings));
      const crossing = options.filter((o) => o.crossings === top);
      const area = Math.min(...crossing.map((o) => o.area));
      const bestOptions = crossing.filter((o) => o.area === area);
      layout.place({ ...next, ...bestOptions[randomInt(random, bestOptions.length)] });
      continue;
    }
    if (!tried.has(next.text)) {
      tried.add(next.text);
      queue.push(next); // später noch einmal, wenn mehr Buchstaben liegen
      continue;
    }
    const substitute = reserve.shift();
    if (!substitute) return null;
    queue.push(substitute);
  }
  return layout;
}

function cellsOf({
  text,
  x,
  y,
  direction,
}: Pick<Placed, 'text' | 'x' | 'y' | 'direction'>): Cell[] {
  const { x: dx, y: dy } = STEP[direction];
  return Array.from({ length: text.length }, (_, i) => ({ x: x + dx * i, y: y + dy * i }));
}

function end(p: Pick<Placed, 'text' | 'x' | 'y' | 'direction'>): Cell {
  const { x: dx, y: dy } = STEP[p.direction];
  return { x: p.x + dx * (p.text.length - 1), y: p.y + dy * (p.text.length - 1) };
}

/** Zeilenweise von links oben: Jedes Anfangsfeld bekommt die nächste Nummer. */
function numberEntries(placed: readonly Placed[]): CrosswordEntry[] {
  const starts = [...new Set(placed.map((p) => p.y * 1000 + p.x))].sort((a, b) => a - b);
  return placed
    .map((p) => ({
      number: starts.indexOf(p.y * 1000 + p.x) + 1,
      direction: p.direction,
      answer: p.entry.answer,
      clue: p.entry.clue,
      cells: cellsOf(p),
    }))
    .sort((a, b) => a.number - b.number || (a.direction === 'across' ? -1 : 1));
}

/**
 * Ein ungenutztes Wort aus dem Pool, dessen Buchstaben sich eigenen Feldern zuordnen lassen.
 * Die Felder verteilen sich möglichst auf verschiedene Antworten.
 */
function chooseSolutionWord(
  entries: readonly ClueEntry[],
  used: ReadonlySet<string>,
  grid: readonly (string | null)[][],
  placed: readonly CrosswordEntry[],
  random: Random,
): CrosswordPuzzle['solutionWord'] {
  const candidates = shuffle(
    entries
      .map((e) => toGridText(e.answer))
      .filter(
        (t) => !used.has(t) && t.length >= SOLUTION_WORD.min && t.length <= SOLUTION_WORD.max,
      ),
    random,
  );
  const wordsOf = (c: Cell) =>
    placed.flatMap((e, i) => (e.cells.some((d) => d.x === c.x && d.y === c.y) ? [i] : []));
  const byLetter = new Map<string, Cell[]>();
  grid.forEach((row, y) =>
    row.forEach((letter, x) => {
      if (letter) byLetter.set(letter, [...(byLetter.get(letter) ?? []), { x, y }]);
    }),
  );

  for (const word of candidates) {
    const cells: Cell[] = [];
    const usedWords = new Set<number>();
    for (const letter of word) {
      const free = shuffle(byLetter.get(letter) ?? [], random).filter(
        (c) => !cells.some((d) => d.x === c.x && d.y === c.y),
      );
      const fresh = free.filter((c) => wordsOf(c).every((w) => !usedWords.has(w)));
      const cell = fresh[0] ?? free[0];
      if (!cell) break;
      cells.push(cell);
      wordsOf(cell).forEach((w) => usedWords.add(w));
    }
    if (cells.length === word.length) return { word, cells };
  }
  return null;
}

export interface ClueGroup {
  heading: 'Waagerecht' | 'Senkrecht';
  /** Frage mit der Zahl der Felder in Klammern, zum Beispiel „Bayerisch für Brötchen (6)“. */
  clues: { number: number; text: string }[];
}

/** Fragen für Vorschau und Druck, getrennt nach Richtung und nach Nummer sortiert. */
export function crosswordClues(puzzle: CrosswordPuzzle): ClueGroup[] {
  const group = (direction: Direction, heading: ClueGroup['heading']): ClueGroup => ({
    heading,
    clues: puzzle.entries
      .filter((e) => e.direction === direction)
      .map((e) => ({ number: e.number, text: `${e.clue} (${e.cells.length})` })),
  });
  return [group('across', 'Waagerecht'), group('down', 'Senkrecht')];
}
