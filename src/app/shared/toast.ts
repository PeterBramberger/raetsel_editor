import { Component, inject, Injectable, signal } from '@angular/core';

export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const VISIBLE_MS = 10_000;

/** Kurze Meldung am unteren Rand, auf Wunsch mit einem Knopf wie „Rückgängig“. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, action?: Toast['action']): void {
    clearTimeout(this.timer);
    this.current.set({ text, action });
    this.timer = setTimeout(() => this.close(), VISIBLE_MS);
  }

  close(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}

@Component({
  selector: 'app-toast',
  template: `
    <div role="status">
      @if (service.current(); as toast) {
        <div class="toast">
          <span>{{ toast.text }}</span>
          @if (toast.action; as action) {
            <button type="button" (click)="service.close(); action.run()">
              {{ action.label }}
            </button>
          }
          <button type="button" aria-label="Meldung schließen" (click)="service.close()">✕</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast {
      position: fixed;
      bottom: 1.5rem;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 0.75rem;
      max-width: calc(100vw - 2rem);
      box-sizing: border-box;
      padding: 0.75rem 1rem;
      border-radius: 0.5rem;
      background: #1f2937;
      color: #fff;
      box-shadow: 0 4px 16px rgb(0 0 0 / 30%);
      z-index: 10;
    }
  `,
})
export class ToastView {
  protected readonly service = inject(ToastService);
}
