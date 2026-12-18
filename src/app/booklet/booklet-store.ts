import { inject, Injectable, signal } from '@angular/core';
import { PuzzleSettings } from '../puzzles/create-puzzle';
import { Puzzle } from '../puzzles/puzzle';
import { SearchSettings } from '../puzzles/word-search';
import { BrowserStorage } from '../shared/storage';

export interface BookletEntry {
  puzzle: Puzzle;
  /** Zum Neuwürfeln, unabhängig von späteren Änderungen an der Wörterliste. */
  settings: PuzzleSettings;
}

export interface Booklet {
  title: string;
  withSolutions: boolean;
  entries: readonly BookletEntry[];
}

const EMPTY: Booklet = { title: '', withSolutions: true, entries: [] };

@Injectable({ providedIn: 'root' })
export class BookletStore {
  private readonly storage = inject(BrowserStorage);
  private readonly state = signal<Booklet>(
    withSettingsType(this.storage.load('booklet', 'Heft', isBooklet) ?? EMPTY),
  );
  readonly booklet = this.state.asReadonly();

  add(entries: readonly BookletEntry[]): void {
    this.setEntries([...this.state().entries, ...entries]);
  }

  insert(entry: BookletEntry, index: number): void {
    const entries = [...this.state().entries];
    entries.splice(index, 0, entry);
    this.setEntries(entries);
  }

  move(from: number, to: number): void {
    const entries = [...this.state().entries];
    if (from === to || to < 0 || to >= entries.length) return;
    entries.splice(to, 0, ...entries.splice(from, 1));
    this.setEntries(entries);
  }

  remove(index: number): void {
    this.setEntries(this.state().entries.filter((_, i) => i !== index));
  }

  /** Ersetzt ein Rätsel an derselben Stelle. Die Kennung bleibt, damit die Zeile dieselbe ist. */
  replace(id: string, entry: BookletEntry): void {
    this.setEntries(
      this.state().entries.map((old) =>
        old.puzzle.id === id ? { ...entry, puzzle: { ...entry.puzzle, id } } : old,
      ),
    );
  }

  /** Leert die Rätsel, Titel und Einstellungen bleiben. */
  clear(): void {
    this.setEntries([]);
  }

  setOptions(options: Partial<Pick<Booklet, 'title' | 'withSolutions'>>): void {
    this.set({ ...this.state(), ...options });
  }

  private setEntries(entries: readonly BookletEntry[]): void {
    this.set({ ...this.state(), entries });
  }

  private set(booklet: Booklet): void {
    this.state.set(booklet);
    this.storage.save('booklet', booklet);
  }
}

/** Prüft gespeicherte Daten so weit, dass Anzeige und PDF nicht daran scheitern. */
function isBooklet(data: unknown): data is Booklet {
  const booklet = data as Booklet | null;
  return (
    typeof booklet?.title === 'string' &&
    typeof booklet.withSolutions === 'boolean' &&
    Array.isArray(booklet.entries) &&
    booklet.entries.every(isEntry)
  );
}

function isEntry(entry: BookletEntry | null): boolean {
  const puzzle = entry?.puzzle;
  const settings = entry?.settings;
  if (typeof puzzle?.id !== 'string' || typeof puzzle.title !== 'string' || !settings) return false;
  if (puzzle.type === 'dot-grid') {
    return (
      puzzle.columns > 1 &&
      puzzle.rows > 1 &&
      Array.isArray(puzzle.edges) &&
      puzzle.edges.every(
        (edge) => Array.isArray(edge) && edge.length === 2 && edge.every(isCell),
      ) &&
      settings.type === 'dot-grid'
    );
  }
  if (puzzle.type === 'sudoku') {
    const isDigits = (rows: unknown, allowNull: boolean) =>
      Array.isArray(rows) &&
      rows.length === 9 &&
      rows.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 9 &&
          row.every((d) => (allowNull && d === null) || (Number.isInteger(d) && d >= 1 && d <= 9)),
      );
    return (
      isDigits(puzzle.givens, true) &&
      isDigits(puzzle.solution, false) &&
      settings.type === 'sudoku' &&
      typeof settings.emptyCells === 'number'
    );
  }
  if (puzzle.type === 'crossword') {
    const width = puzzle.grid?.[0]?.length;
    return (
      width > 0 &&
      puzzle.grid.every((row) => Array.isArray(row) && row.length === width) &&
      Array.isArray(puzzle.entries) &&
      puzzle.entries.every(
        (e) =>
          typeof e?.number === 'number' &&
          typeof e.clue === 'string' &&
          typeof e.answer === 'string' &&
          (e.direction === 'across' || e.direction === 'down') &&
          Array.isArray(e.cells) &&
          e.cells.every(isCell),
      ) &&
      (puzzle.solutionWord === null ||
        (typeof puzzle.solutionWord?.word === 'string' &&
          Array.isArray(puzzle.solutionWord.cells) &&
          puzzle.solutionWord.cells.every(isCell))) &&
      settings.type === 'crossword' &&
      Array.isArray(settings.entries) &&
      typeof settings.count === 'number' &&
      typeof settings.withSolutionWord === 'boolean'
    );
  }
  const columns = puzzle.grid?.[0]?.length;
  const isSearch =
    columns > 0 &&
    puzzle.grid.every((row) => Array.isArray(row) && row.length === columns) &&
    Array.isArray(puzzle.placements) &&
    puzzle.placements.every(
      (p) => typeof p?.text === 'string' && Array.isArray(p.cells) && p.cells.every(isCell),
    );
  if (puzzle.type === 'number-search') return isSearch && settings.type === 'number-search';
  return (
    puzzle.type === 'word-search' &&
    isSearch &&
    'words' in settings &&
    Array.isArray(settings.words) &&
    typeof settings.wordCount === 'number' &&
    typeof settings.size === 'number'
  );
}

function isCell(cell: { x: number; y: number } | null): boolean {
  return typeof cell?.x === 'number' && typeof cell.y === 'number';
}

/** Hefte aus der Zeit vor der Zahlensuche haben in `settings` noch kein `type`. */
function withSettingsType(booklet: Booklet): Booklet {
  return {
    ...booklet,
    entries: booklet.entries.map((entry) =>
      entry.puzzle.type === 'word-search' && !entry.settings.type
        ? { ...entry, settings: { ...(entry.settings as SearchSettings), type: 'word-search' } }
        : entry,
    ),
  };
}
