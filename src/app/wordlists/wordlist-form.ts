import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { checkName, checkWords, MAX_NAME_LENGTH, MIN_WORDS } from './validation';
import { Wordlist } from './wordlist';

interface Row {
  key: number;
  value: string;
}

@Component({
  selector: 'app-wordlist-form',
  template: `
    <form novalidate (submit)="$event.preventDefault(); save()">
      <label class="name">
        Name der Liste
        <input
          #nameField
          data-field="name"
          [value]="name()"
          [attr.maxlength]="maxNameLength"
          [readOnly]="nameFixed()"
          [attr.aria-invalid]="!!nameError()"
          aria-describedby="name-error"
          (input)="name.set(nameField.value)"
          (keydown.enter)="$event.preventDefault(); focusWord(0)"
        />
      </label>
      @if (nameFixed()) {
        <p class="hint">Der Name mitgelieferter Listen ist fest.</p>
      }
      <p id="name-error" class="error">{{ nameError() }}</p>

      <h3>Wörter</h3>
      <ol>
        @for (row of rows(); track row.key; let i = $index) {
          <li>
            <div class="word">
              <input
                #wordField
                data-field="word"
                [value]="row.value"
                [attr.aria-label]="'Wort ' + (i + 1)"
                [attr.aria-invalid]="!!errors()[i]"
                [attr.aria-describedby]="'word-error-' + row.key"
                (input)="setWord(row.key, wordField.value)"
                (keydown.enter)="$event.preventDefault(); nextWord(i)"
              />
              <button
                type="button"
                [attr.aria-label]="'Wort ' + (i + 1) + ' entfernen'"
                (click)="removeRow(i)"
              >
                ✕
              </button>
            </div>
            <span class="error" [id]="'word-error-' + row.key">{{ errors()[i] }}</span>
          </li>
        }
      </ol>
      <button type="button" class="add-word" (click)="addRow()">+ Wort hinzufügen</button>

      <p aria-live="polite" [class.error]="submitted() && check().missing > 0">
        @if (check().missing; as missing) {
          Noch {{ missing }} {{ missing === 1 ? 'Wort' : 'Wörter' }} bis zum Speichern.
        } @else {
          {{ check().words.length }} Wörter.
        }
      </p>
      <div class="row">
        <button type="submit" class="primary">Speichern</button>
        <button type="button" (click)="cancelled.emit()">Abbrechen</button>
      </div>
    </form>
  `,
  styles: `
    .name {
      display: grid;
      gap: 0.25rem;
      max-width: 26rem;
      font-weight: 600;
    }
    input[readonly] {
      background: #eef1f5;
    }
    [aria-invalid='true'] {
      border-color: var(--error);
    }
    p:empty {
      display: none;
    }
    ol {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
      gap: 0.5rem 1.5rem;
      margin: 0 0 0.75rem;
      padding: 0;
      list-style: none;
    }
    .word {
      display: flex;
      gap: 0.35rem;
    }
    .word input {
      flex: 1;
      min-width: 0;
    }
  `,
})
export class WordlistForm {
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  /** Bei einer neuen Liste sind Name und Wörter leer. */
  readonly list = input.required<Wordlist>();
  readonly otherNames = input.required<readonly string[]>();
  readonly nameFixed = input(false);
  readonly saved = output<Wordlist>();
  readonly cancelled = output<void>();

  protected readonly maxNameLength = MAX_NAME_LENGTH;
  private nextKey = 0;
  protected readonly name = linkedSignal(() => this.list().name);
  protected readonly rows = linkedSignal<Row[]>(() => {
    const words = this.list().words;
    const values = words.length > 0 ? [...words, ''] : Array<string>(MIN_WORDS).fill('');
    return values.map((value) => this.newRow(value));
  });
  /** Fehler erscheinen erst nach dem ersten Speicherversuch. */
  protected readonly submitted = signal(false);
  protected readonly check = computed(() => checkWords(this.rows().map((row) => row.value)));
  protected readonly errors = computed(() => (this.submitted() ? this.check().errors : []));
  private readonly nameProblem = computed(() =>
    this.nameFixed() ? null : checkName(this.name(), this.otherNames()),
  );
  protected readonly nameError = computed(() => (this.submitted() ? this.nameProblem() : null));

  readonly dirty = computed(() => {
    const { name, words } = this.list();
    const entered = this.rows()
      .map((row) => row.value.trim())
      .filter(Boolean);
    return this.name() !== name || entered.join('\n') !== words.join('\n');
  });

  protected setWord(key: number, value: string): void {
    this.rows.update((rows) => rows.map((row) => (row.key === key ? { key, value } : row)));
  }

  protected addRow(): void {
    this.rows.update((rows) => [...rows, this.newRow('')]);
    this.focusWord(this.rows().length - 1);
  }

  protected removeRow(index: number): void {
    this.rows.update((rows) => {
      const rest = rows.filter((_, i) => i !== index);
      return rest.length > 0 ? rest : [this.newRow('')];
    });
    this.focusWord(Math.min(index, this.rows().length - 1));
  }

  protected nextWord(index: number): void {
    if (index === this.rows().length - 1) this.addRow();
    else this.focusWord(index + 1);
  }

  protected focusWord(index: number): void {
    this.focus(() => this.host.querySelectorAll<HTMLElement>('[data-field=word]')[index]);
  }

  protected save(): void {
    this.submitted.set(true);
    const { words, errors, missing } = this.check();
    if (this.nameProblem()) {
      this.focus(() => this.host.querySelector<HTMLElement>('[data-field=name]'));
    } else if (errors.some((error) => error !== null)) {
      this.focusWord(errors.findIndex((error) => error !== null));
    } else if (missing > 0) {
      const empty = this.rows().findIndex((row) => row.value.trim() === '');
      if (empty >= 0) this.focusWord(empty);
      else this.addRow();
    } else {
      this.saved.emit({ id: this.list().id, name: this.name().trim(), words });
    }
  }

  private newRow(value: string): Row {
    return { key: this.nextKey++, value };
  }

  private focus(find: () => HTMLElement | null | undefined): void {
    afterNextRender(() => find()?.focus(), { injector: this.injector });
  }
}
