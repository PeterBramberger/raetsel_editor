import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { DialogService } from '../shared/dialog';
import { download } from '../shared/download';
import { importCollection } from '../shared/import-collection';
import { ToastService } from '../shared/toast';
import { CluePool } from './cluepool';
import { CluePoolForm } from './cluepool-form';
import { CluePoolStore } from './cluepool-store';
import { parseCluePoolFile } from './validation';

@Component({
  selector: 'app-cluepools-view',
  imports: [CluePoolForm],
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
  template: `
    @if (store.status() === 'loading') {
      <p role="status">Fragenpools werden geladen …</p>
    } @else if (store.status() === 'error') {
      <div class="panel" role="alert">
        <p>Die Fragenpools konnten nicht geladen werden.</p>
        <button type="button" (click)="store.load()">Erneut versuchen</button>
      </div>
    } @else if (editing(); as pool) {
      <section class="panel">
        <h2>{{ pool.name ? 'Pool „' + pool.name + '“ bearbeiten' : 'Neuer Pool' }}</h2>
        <app-cluepool-form
          [pool]="pool"
          [otherNames]="otherNames()"
          [nameFixed]="store.origin(pool.id) !== 'own'"
          (saved)="save($event)"
          (cancelled)="cancel()"
        />
      </section>
    } @else {
      <section class="panel">
        <div class="row">
          <button type="button" class="primary" (click)="create()">Neuer Pool</button>
          <button type="button" [disabled]="!store.localItems().length" (click)="exportPools()">
            Pools exportieren
          </button>
          <button type="button" (click)="fileField.click()">Pools importieren</button>
          <input
            #fileField
            type="file"
            accept=".json,application/json"
            hidden
            (change)="importFile(fileField)"
          />
        </div>
        <p class="hint">
          Fragenpools liefern Fragen und Antworten für Kreuzworträtsel. Eigene und geänderte Pools
          liegen nur in diesem Browser. Der Export sichert sie als Datei.
        </p>

        <h2>Eigene Pools</h2>
        <ul>
          @for (pool of store.ownItems(); track pool.id) {
            <li>
              <span class="name">{{ pool.name }}</span>
              <span class="hint">{{ pool.entries.length }} Einträge</span>
              <button
                type="button"
                [attr.aria-label]="pool.name + ' bearbeiten'"
                (click)="edit(pool)"
              >
                Bearbeiten
              </button>
              <button
                type="button"
                [attr.aria-label]="pool.name + ' löschen'"
                (click)="remove(pool)"
              >
                Löschen
              </button>
            </li>
          } @empty {
            <li class="hint">Noch keine eigenen Pools.</li>
          }
        </ul>

        <h2>Mitgelieferte Pools</h2>
        <ul>
          @for (pool of store.suppliedItems(); track pool.id) {
            <li>
              <span class="name">{{ pool.name }}</span>
              <span class="hint">
                {{ pool.entries.length }} Einträge{{
                  store.origin(pool.id) === 'changed' ? ', geändert' : ''
                }}
              </span>
              <button
                type="button"
                [attr.aria-label]="pool.name + ' bearbeiten'"
                (click)="edit(pool)"
              >
                Bearbeiten
              </button>
              @if (store.origin(pool.id) === 'changed') {
                <button
                  type="button"
                  [attr.aria-label]="pool.name + ' zurücksetzen'"
                  (click)="reset(pool)"
                >
                  Zurücksetzen
                </button>
              }
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem;
      padding: 0.4rem 0;
      border-bottom: 1px solid var(--border);
    }
    .name {
      flex: 1 1 12rem;
      overflow-wrap: anywhere;
    }
  `,
})
export class CluePoolsView {
  protected readonly store = inject(CluePoolStore);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly form = viewChild(CluePoolForm);

  protected readonly editing = signal<CluePool | null>(null);
  protected readonly otherNames = computed(() =>
    this.store
      .items()
      .filter((pool) => pool.id !== this.editing()?.id)
      .map((pool) => pool.name),
  );

  /** Fragt bei ungespeicherten Änderungen nach. Wahr heißt: Die Ansicht darf verlassen werden. */
  async confirmLeave(): Promise<boolean> {
    if (!this.form()?.dirty()) return true;
    return this.dialogs.confirm(
      'Änderungen verwerfen?',
      'Der Pool ist noch nicht gespeichert.',
      'Verwerfen',
    );
  }

  protected warnBeforeUnload(event: Event): void {
    if (this.form()?.dirty()) event.preventDefault();
  }

  protected create(): void {
    this.editing.set({ id: this.store.newId(), name: '', entries: [] });
  }

  protected edit(pool: CluePool): void {
    this.editing.set(pool);
  }

  protected save(pool: CluePool): void {
    this.store.save(pool);
    this.editing.set(null);
    this.toasts.show(`„${pool.name}“ ist gespeichert.`);
  }

  protected async cancel(): Promise<void> {
    if (await this.confirmLeave()) this.editing.set(null);
  }

  protected async remove(pool: CluePool): Promise<void> {
    const sure = await this.dialogs.confirm(
      'Pool löschen?',
      `„${pool.name}“ wird gelöscht. Rätsel im Heft bleiben erhalten.`,
      'Löschen',
    );
    if (sure) this.store.remove(pool.id);
  }

  protected async reset(pool: CluePool): Promise<void> {
    const sure = await this.dialogs.confirm(
      'Pool zurücksetzen?',
      `Deine Änderungen an „${pool.name}“ gehen verloren.`,
      'Zurücksetzen',
    );
    if (sure) this.store.reset(pool.id);
  }

  protected exportPools(): void {
    const json = JSON.stringify(this.store.exportFile(), null, 2);
    download(new Blob([json], { type: 'application/json' }), 'fragenpools.json');
  }

  protected importFile(field: HTMLInputElement): Promise<void> {
    return importCollection(field, this.store, parseCluePoolFile, this.dialogs, this.toasts, {
      one: 'Pool',
      many: 'Pools',
      nothing: 'Kein Pool übernommen.',
    });
  }
}
