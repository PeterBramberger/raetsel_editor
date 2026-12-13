import {
  Component,
  effect,
  ElementRef,
  inject,
  Injectable,
  signal,
  viewChild,
} from '@angular/core';

export interface DialogButton<T> {
  label: string;
  value: T;
  primary?: boolean;
}

export interface DialogOptions<T> {
  title: string;
  text: string;
  /** Wird als Aufzählung unter dem Text gezeigt. */
  items?: readonly string[];
  buttons: readonly DialogButton<T>[];
  /** Antwort bei Esc. */
  escape: T;
}

interface OpenDialog {
  options: DialogOptions<unknown>;
  resolve: (value: unknown) => void;
}

/** Stellt Rückfragen. Mehrere gleichzeitige Fragen erscheinen nacheinander. */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly queue = signal<readonly OpenDialog[]>([]);
  readonly current = () => this.queue()[0]?.options;

  ask<T>(options: DialogOptions<T>): Promise<T> {
    return new Promise<T>((resolve) => {
      const entry: OpenDialog = { options, resolve: resolve as (value: unknown) => void };
      this.queue.update((queue) => [...queue, entry]);
    });
  }

  confirm(title: string, text: string, yes: string): Promise<boolean> {
    return this.ask({
      title,
      text,
      buttons: [
        { label: yes, value: true, primary: true },
        { label: 'Abbrechen', value: false },
      ],
      escape: false,
    });
  }

  answer(value: unknown): void {
    const [first, ...rest] = this.queue();
    this.queue.set(rest);
    first?.resolve(value);
  }
}

@Component({
  selector: 'app-dialog',
  template: `
    <dialog #dialog aria-labelledby="dialog-title" (cancel)="escape($event)">
      @if (service.current(); as options) {
        <h2 id="dialog-title">{{ options.title }}</h2>
        <p>{{ options.text }}</p>
        @if (options.items?.length) {
          <ul>
            @for (item of options.items; track $index) {
              <li>{{ item }}</li>
            }
          </ul>
        }
        <div class="row">
          @for (button of options.buttons; track $index) {
            <button
              type="button"
              [class.primary]="button.primary"
              (click)="service.answer(button.value)"
            >
              {{ button.label }}
            </button>
          }
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog {
      max-width: 32rem;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 1.5rem;
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 45%);
    }
    h2 {
      margin-top: 0;
    }
    ul {
      max-height: 12rem;
      overflow: auto;
    }
  `,
})
export class Dialog {
  protected readonly service = inject(DialogService);
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.element().nativeElement;
      const open = !!this.service.current();
      if (open && !dialog.open) dialog.showModal();
      if (!open && dialog.open) dialog.close();
    });
  }

  protected escape(event: Event): void {
    event.preventDefault();
    this.service.answer(this.service.current()?.escape);
  }
}
