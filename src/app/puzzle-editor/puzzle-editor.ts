import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { BookletStore } from '../booklet/booklet-store';
import { createPuzzle, PuzzleResult, PuzzleSettings } from '../puzzles/create-puzzle';
import { DOT_GRID_LEVELS } from '../puzzles/dot-grid';
import { NUMBER_LENGTH, NUMBER_SEARCH_SIZES } from '../puzzles/number-search';
import { Puzzle } from '../puzzles/puzzle';
import { SUDOKU_LEVELS } from '../puzzles/sudoku';
import { WORD_SEARCH_SIZES } from '../puzzles/word-search';
import { newSeed } from '../shared/new-seed';
import { ToastService } from '../shared/toast';
import { WordlistStore } from '../wordlists/wordlist-store';
import { DotGridPreview } from './dot-grid-preview';
import { PuzzleMaker } from './puzzle-maker';
import { PuzzlePreview } from './puzzle-preview';
import { SudokuPreview } from './sudoku-preview';
import { UnplacedDialog } from './unplaced-dialog';

const MAX_AMOUNT = 50;
const MAX_NUMBERS = 30;
const KINDS: readonly { type: Puzzle['type']; label: string }[] = [
  { type: 'word-search', label: 'Wörtersuche' },
  { type: 'number-search', label: 'Zahlensuche' },
  { type: 'dot-grid', label: 'Punkteraster' },
  { type: 'sudoku', label: 'Sudoku' },
];
const DEFAULT_NUMBERS = NUMBER_SEARCH_SIZES[NUMBER_SEARCH_SIZES.length - 1];
const DEFAULT_SIZE = WORD_SEARCH_SIZES[WORD_SEARCH_SIZES.length - 1];

@Component({
  selector: 'app-puzzle-editor',
  imports: [DotGridPreview, PuzzlePreview, SudokuPreview],
  templateUrl: './puzzle-editor.html',
  styleUrl: './puzzle-editor.css',
})
export class PuzzleEditor {
  protected readonly store = inject(WordlistStore);
  private readonly bookletStore = inject(BookletStore);
  private readonly maker = inject(PuzzleMaker);
  private readonly unplacedDialog = inject(UnplacedDialog);
  private readonly toasts = inject(ToastService);

  /** Nur in der sichtbaren Ansicht darf das Popup erscheinen. */
  readonly active = input(true);

  protected readonly sizes = WORD_SEARCH_SIZES;
  protected readonly maxAmount = MAX_AMOUNT;
  protected readonly kinds = KINDS;
  protected readonly numberSizes = NUMBER_SEARCH_SIZES;
  protected readonly numberLength = NUMBER_LENGTH;
  protected readonly maxNumbers = MAX_NUMBERS;
  protected readonly levels = DOT_GRID_LEVELS;
  protected readonly sudokuLevels = SUDOKU_LEVELS;

  protected readonly kind = signal<Puzzle['type']>('word-search');

  private readonly selectedId = signal<string | null>(null);
  protected readonly list = computed(
    () => this.store.lists().find((l) => l.id === this.selectedId()) ?? this.store.lists()[0],
  );
  protected readonly excluded = linkedSignal({
    source: this.list,
    computation: (): ReadonlySet<string> => new Set(),
  });
  protected readonly words = computed(() =>
    (this.list()?.words ?? []).filter((word) => !this.excluded().has(word)),
  );
  protected readonly size = signal(DEFAULT_SIZE.size);
  private readonly requestedCount = signal(DEFAULT_SIZE.wordCount);
  protected readonly wordCount = computed(() =>
    Math.min(this.requestedCount(), this.words().length),
  );
  private readonly seed = signal(newSeed());
  protected readonly showSolution = signal(false);
  protected readonly amount = signal(1);

  protected readonly numberSize = signal<number>(DEFAULT_NUMBERS.size);
  protected readonly numberCount = signal<number>(DEFAULT_NUMBERS.count);
  protected readonly minLength = signal<number>(NUMBER_LENGTH.defaultMin);
  protected readonly maxLength = signal<number>(NUMBER_LENGTH.defaultMax);
  protected readonly level = signal<(typeof DOT_GRID_LEVELS)[number]>(DOT_GRID_LEVELS[1]);
  protected readonly sudokuLevel = signal<(typeof SUDOKU_LEVELS)[number]>(SUDOKU_LEVELS[2]);

  private readonly settings = computed<PuzzleSettings>(() => {
    switch (this.kind()) {
      case 'word-search':
        return {
          type: 'word-search',
          words: this.words(),
          wordCount: this.wordCount(),
          size: this.size(),
        };
      case 'number-search':
        return {
          type: 'number-search',
          minLength: this.minLength(),
          maxLength: this.maxLength(),
          count: this.numberCount(),
          size: this.numberSize(),
        };
      case 'dot-grid': {
        const { points, lines } = this.level();
        return { type: 'dot-grid', columns: points, rows: points, lines };
      }
      case 'sudoku':
        return { type: 'sudoku', emptyCells: this.sudokuLevel().emptyCells };
    }
  });
  private readonly title = computed(() => {
    switch (this.kind()) {
      case 'word-search':
        return this.list()?.name ?? '';
      case 'sudoku':
        return `Sudoku – ${this.sudokuLevel().label}`;
      default:
        return KINDS.find((kind) => kind.type === this.kind())!.label;
    }
  });
  /** `null`, solange kein Wort ausgewählt ist. */
  protected readonly result = computed<PuzzleResult | null>(() => {
    const settings = this.settings();
    if (settings.type === 'word-search' && settings.words.length === 0) return null;
    return createPuzzle(settings, this.title(), this.seed());
  });

  private askedFor: PuzzleResult | null = null;

  constructor() {
    effect(() => {
      const result = this.result();
      if (!this.active() || !result?.unplaced.length || result === this.askedFor) return;
      this.askedFor = result;
      untracked(() => void this.askAboutPreview(result));
    });
  }

  protected selectList(id: string): void {
    this.selectedId.set(id);
  }

  protected selectSize(size: number): void {
    this.size.set(size);
    this.requestedCount.set(this.sizes.find((s) => s.size === size)!.wordCount);
  }

  protected setWordCount(field: HTMLInputElement): void {
    this.requestedCount.set(readNumber(field, this.wordCount(), this.words().length));
  }

  protected selectNumberSize({ size, count }: (typeof NUMBER_SEARCH_SIZES)[number]): void {
    this.numberSize.set(size);
    this.numberCount.set(count);
  }

  protected setNumberCount(field: HTMLInputElement): void {
    this.numberCount.set(readNumber(field, this.numberCount(), MAX_NUMBERS));
  }

  /** Die andere Grenze wandert mit, damit die kürzeste Zahl nie länger ist als die längste. */
  protected setMinLength(field: HTMLInputElement): void {
    const { min, max } = NUMBER_LENGTH;
    this.minLength.set(readNumber(field, this.minLength(), max, min));
    this.maxLength.update((length) => Math.max(length, this.minLength()));
  }

  protected setMaxLength(field: HTMLInputElement): void {
    const { min, max } = NUMBER_LENGTH;
    this.maxLength.set(readNumber(field, this.maxLength(), max, min));
    this.minLength.update((length) => Math.min(length, this.maxLength()));
  }

  protected setAmount(field: HTMLInputElement): void {
    this.amount.set(readNumber(field, this.amount(), MAX_AMOUNT));
  }

  protected toggleWord(word: string, checked: boolean): void {
    this.excluded.update((excluded) => {
      const next = new Set(excluded);
      if (checked) next.delete(word);
      else next.add(word);
      return next;
    });
  }

  protected checkAll(checked: boolean): void {
    this.excluded.set(new Set(checked ? [] : this.list()?.words));
  }

  protected reroll(): void {
    this.seed.set(newSeed());
  }

  protected async addToBooklet(): Promise<void> {
    const result = this.result();
    if (!result?.puzzle) return;
    const title = this.title();
    const amount = this.amount();
    const preview = { seed: this.seed(), result };
    const { puzzles, settings } = await this.maker.create(this.settings(), title, amount, preview);
    this.bookletStore.add(puzzles.map((puzzle) => ({ puzzle, settings })));
    this.toasts.show(
      puzzles.length < amount
        ? `Nur ${puzzles.length} von ${amount} Rätseln ließen sich erstellen und liegen im Heft.`
        : amount === 1
          ? `„${title}“ liegt im Heft.`
          : `${amount} Rätsel „${title}“ liegen im Heft.`,
    );
    this.reroll();
  }

  private async askAboutPreview(result: PuzzleResult): Promise<void> {
    const settings = this.settings();
    if (settings.type !== 'word-search') return;
    const size = await this.unplacedDialog.ask(settings, [this.seed()], result.unplaced);
    // Nur die Größe ändern, Wörter und Anzahl bleiben.
    if (size !== null) this.size.set(size);
  }
}

/** Liest eine ganze Zahl von `min` bis `max` und zeigt den tatsächlich übernommenen Wert an. */
function readNumber(field: HTMLInputElement, fallback: number, max: number, min = 1): number {
  const entered = Math.round(field.valueAsNumber);
  const value = Number.isNaN(entered) ? fallback : Math.min(Math.max(entered, min), max);
  field.value = String(value);
  return value;
}
