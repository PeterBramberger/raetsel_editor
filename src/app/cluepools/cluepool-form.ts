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
import { checkName, MAX_NAME_LENGTH } from '../shared/collection-file';
import { CluePool } from './cluepool';
import { checkEntries, MAX_CLUE, MIN_ENTRIES } from './validation';

interface Row {
  key: number;
  answer: string;
  clue: string;
}

@Component({
  selector: 'app-cluepool-form',
  template: `
    <form novalidate (submit)="$event.preventDefault(); save()">
      <label class="name">
        Name des Pools
        <input
          #nameField
          data-field="name"
          [value]="name()"
          [attr.maxlength]="maxNameLength"
          [readOnly]="nameFixed()"
          [attr.aria-invalid]="!!nameError()"
          aria-describedby="pool-name-error"
          (input)="name.set(nameField.value)"
          (keydown.enter)="$event.preventDefault(); focusField(0, 'answer')"
        />
      </label>
      @if (nameFixed()) {
        <p class="hint">Der Name mitgelieferter Pools ist fest.</p>
      }
      <p id="pool-name-error" class="error">{{ nameError() }}</p>

      <h3>Fragen und Antworten</h3>
      <ol>
        @for (row of rows(); track row.key; let i = $index) {
          <li>
            <span class="number" aria-hidden="true">{{ i + 1 }}</span>
            <div class="field">
              <input
                #answerField
                data-field="answer"
                placeholder="Antwort"
                [value]="row.answer"
                [attr.aria-label]="'Antwort ' + (i + 1)"
                [attr.aria-invalid]="!!errors()[i]?.answer"
                [attr.aria-describedby]="'answer-error-' + row.key"
                (input)="setRow(row.key, 'answer', answerField.value)"
                (keydown.enter)="$event.preventDefault(); focusField(i, 'clue')"
              />
              <span class="error" [id]="'answer-error-' + row.key">{{ errors()[i]?.answer }}</span>
            </div>
            <div class="field">
              <input
                #clueField
                data-field="clue"
                placeholder="Frage"
                [value]="row.clue"
                [attr.maxlength]="maxClue"
                [attr.aria-label]="'Frage ' + (i + 1)"
                [attr.aria-invalid]="!!errors()[i]?.clue"
                [attr.aria-describedby]="'clue-error-' + row.key"
                (input)="setRow(row.key, 'clue', clueField.value)"
                (keydown.enter)="$event.preventDefault(); nextRow(i)"
              />
              <span class="error" [id]="'clue-error-' + row.key">{{ errors()[i]?.clue }}</span>
            </div>
            <button
              type="button"
              [attr.aria-label]="'Eintrag ' + (i + 1) + ' entfernen'"
              (click)="removeRow(i)"
            >
              ✕
            </button>
          </li>
        }
      </ol>
      <button type="button" class="add-entry" (click)="addRow()">+ Eintrag hinzufügen</button>

      <p aria-live="polite" [class.error]="submitted() && check().missing > 0">
        @if (check().missing; as missing) {
          Noch {{ missing }} {{ missing === 1 ? 'Eintrag' : 'Einträge' }} bis zum Speichern.
        } @else {
          {{ check().entries.length }} Einträge.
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
      gap: 0.5rem;
      margin: 0 0 0.75rem;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: 2rem minmax(8rem, 14rem) minmax(10rem, 1fr) auto;
      gap: 0.35rem;
      align-items: start;
    }
    .number {
      padding-top: 0.4rem;
      text-align: right;
      color: var(--muted);
    }
    .field {
      display: grid;
      min-width: 0;
    }
    .field input {
      min-width: 0;
    }
  `,
})
export class CluePoolForm {
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  /** Bei einem neuen Pool sind Name und Einträge leer. */
  readonly pool = input.required<CluePool>();
  readonly otherNames = input.required<readonly string[]>();
  readonly nameFixed = input(false);
  readonly saved = output<CluePool>();
  readonly cancelled = output<void>();

  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly maxClue = MAX_CLUE;
  private nextKey = 0;
  protected readonly name = linkedSignal(() => this.pool().name);
  protected readonly rows = linkedSignal<Row[]>(() => {
    const entries = this.pool().entries;
    const values =
      entries.length > 0
        ? [...entries, { answer: '', clue: '' }]
        : Array.from({ length: MIN_ENTRIES }, () => ({ answer: '', clue: '' }));
    return values.map((entry) => this.newRow(entry.answer, entry.clue));
  });
  /** Fehler erscheinen erst nach dem ersten Speicherversuch. */
  protected readonly submitted = signal(false);
  protected readonly check = computed(() => checkEntries(this.rows()));
  protected readonly errors = computed(() => (this.submitted() ? this.check().errors : []));
  private readonly nameProblem = computed(() =>
    this.nameFixed() ? null : checkName(this.name(), this.otherNames()),
  );
  protected readonly nameError = computed(() => (this.submitted() ? this.nameProblem() : null));

  readonly dirty = computed(() => {
    const { name, entries } = this.pool();
    const entered = this.rows()
      .map((row) => `${row.answer.trim()}\t${row.clue.trim()}`)
      .filter((line) => line !== '\t');
    const original = entries.map((entry) => `${entry.answer}\t${entry.clue}`);
    return this.name() !== name || entered.join('\n') !== original.join('\n');
  });

  protected setRow(key: number, field: 'answer' | 'clue', value: string): void {
    this.rows.update((rows) =>
      rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  protected addRow(): void {
    this.rows.update((rows) => [...rows, this.newRow('', '')]);
    this.focusField(this.rows().length - 1, 'answer');
  }

  protected removeRow(index: number): void {
    this.rows.update((rows) => {
      const rest = rows.filter((_, i) => i !== index);
      return rest.length > 0 ? rest : [this.newRow('', '')];
    });
    this.focusField(Math.min(index, this.rows().length - 1), 'answer');
  }

  protected nextRow(index: number): void {
    if (index === this.rows().length - 1) this.addRow();
    else this.focusField(index + 1, 'answer');
  }

  protected focusField(index: number, field: 'answer' | 'clue'): void {
    this.focus(() => this.host.querySelectorAll<HTMLElement>(`[data-field=${field}]`)[index]);
  }

  protected save(): void {
    this.submitted.set(true);
    const { entries, errors, missing } = this.check();
    const wrong = errors.findIndex((e) => e.answer || e.clue);
    if (this.nameProblem()) {
      this.focus(() => this.host.querySelector<HTMLElement>('[data-field=name]'));
    } else if (wrong >= 0) {
      this.focusField(wrong, errors[wrong].answer ? 'answer' : 'clue');
    } else if (missing > 0) {
      const empty = this.rows().findIndex((row) => !row.answer.trim() && !row.clue.trim());
      if (empty >= 0) this.focusField(empty, 'answer');
      else this.addRow();
    } else {
      this.saved.emit({ id: this.pool().id, name: this.name().trim(), entries });
    }
  }

  private newRow(answer: string, clue: string): Row {
    return { key: this.nextKey++, answer, clue };
  }

  private focus(find: () => HTMLElement | null | undefined): void {
    afterNextRender(() => find()?.focus(), { injector: this.injector });
  }
}
