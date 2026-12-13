export interface PositionedWord {
  text: string;
  x: number;
  row: number;
}

const MAX_COLUMNS = 6;
const GAP = 5;

/**
 * Verteilt Wörter spaltenweise. `rowsPerPage` nennt die Zeilen je Seite, der letzte Wert gilt für
 * alle weiteren. Es gibt so viele Spalten wie nötig, aber mindestens `minColumns`, wenn sie in die
 * Breite passen. Reicht eine Seite nicht, geht es auf der nächsten weiter.
 */
export function layoutWords(
  words: readonly string[],
  rowsPerPage: readonly number[],
  minColumns: number,
  width: number,
  widthOf: (word: string) => number,
): PositionedWord[][] {
  const pages: PositionedWord[][] = [];
  let rest = words;
  while (rest.length > 0 || pages.length === 0) {
    const rows = rowsPerPage[Math.min(pages.length, rowsPerPage.length - 1)];
    const page = layoutPage(rest, rows, minColumns, width, widthOf);
    pages.push(page);
    rest = rest.slice(page.length);
  }
  return pages;
}

function layoutPage(
  words: readonly string[],
  rows: number,
  minColumns: number,
  width: number,
  widthOf: (word: string) => number,
): PositionedWord[] {
  let best: PositionedWord[] = [];
  // Erst die gewünschte und höhere Spaltenzahlen, dann notfalls weniger.
  const candidates = [...range(minColumns, MAX_COLUMNS), ...range(1, minColumns - 1).reverse()];
  for (const columns of candidates) {
    const chunk = words.slice(0, columns * rows);
    if (chunk.length <= best.length) continue;
    const perColumn = Math.ceil(chunk.length / columns);
    const widths = range(0, columns - 1).map((column) =>
      Math.max(0, ...chunk.slice(column * perColumn, (column + 1) * perColumn).map(widthOf)),
    );
    const starts = columnStarts(widths, width);
    if (!starts) continue;
    best = chunk.map((text, i) => ({
      text,
      x: starts[Math.floor(i / perColumn)],
      row: i % perColumn,
    }));
    if (best.length === words.length) break;
  }
  return best;
}

/** Gleich breite Spalten, oder angepasste, wenn ein Wort sonst in die nächste ragt. */
function columnStarts(widths: number[], width: number): number[] | null {
  const equal = width / widths.length;
  if (widths.every((w, i) => w + (i < widths.length - 1 ? GAP : 0) <= equal)) {
    return widths.map((_, i) => i * equal);
  }
  const used = widths.reduce((sum, w) => sum + w, 0) + GAP * (widths.length - 1);
  if (used > width) return null;
  let x = 0;
  return widths.map((w) => {
    const start = x;
    x += w + GAP;
    return start;
  });
}

function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}
