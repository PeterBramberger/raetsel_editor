import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { DialogService } from '../shared/dialog';
import { download } from '../shared/download';
import { ToastService } from '../shared/toast';
import { parseWordlistFile } from './validation';
import { Wordlist } from './wordlist';
import { WordlistForm } from './wordlist-form';
import { WordlistStore } from './wordlist-store';

@Component({
  selector: 'app-wordlists-view',
  imports: [WordlistForm],
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
  template: `
    @if (editing(); as list) {
      <section class="panel">
        <h2>{{ list.name ? 'Liste „' + list.name + '“ bearbeiten' : 'Neue Liste' }}</h2>
        <app-wordlist-form
          [list]="list"
          [otherNames]="otherNames()"
          [nameFixed]="store.origin(list.id) !== 'own'"
          (saved)="save($event)"
          (cancelled)="cancel()"
        />
      </section>
    } @else {
      <section class="panel">
        <div class="row">
          <button type="button" class="primary" (click)="create()">Neue Liste</button>
          <button type="button" [disabled]="!store.localLists().length" (click)="exportLists()">
            Listen exportieren
          </button>
          <button type="button" (click)="fileField.click()">Listen importieren</button>
          <input
            #fileField
            type="file"
            accept=".json,application/json"
            hidden
            (change)="importFile(fileField)"
          />
        </div>
        <p class="hint">
          Eigene und geänderte Listen liegen nur in diesem Browser. Der Export sichert sie als
          Datei.
        </p>

        <h2>Eigene Listen</h2>
        <ul>
          @for (list of store.ownLists(); track list.id) {
            <li>
              <span class="name">{{ list.name }}</span>
              <span class="hint">{{ list.words.length }} Wörter</span>
              <button
                type="button"
                [attr.aria-label]="list.name + ' bearbeiten'"
                (click)="edit(list)"
              >
                Bearbeiten
              </button>
              <button
                type="button"
                [attr.aria-label]="list.name + ' löschen'"
                (click)="remove(list)"
              >
                Löschen
              </button>
            </li>
          } @empty {
            <li class="hint">Noch keine eigenen Listen.</li>
          }
        </ul>

        <h2>Mitgelieferte Listen</h2>
        <ul>
          @for (list of store.suppliedLists(); track list.id) {
            <li>
              <span class="name">{{ list.name }}</span>
              <span class="hint">
                {{ list.words.length }} Wörter{{
                  store.origin(list.id) === 'changed' ? ', geändert' : ''
                }}
              </span>
              <button
                type="button"
                [attr.aria-label]="list.name + ' bearbeiten'"
                (click)="edit(list)"
              >
                Bearbeiten
              </button>
              @if (store.origin(list.id) === 'changed') {
                <button
                  type="button"
                  [attr.aria-label]="list.name + ' zurücksetzen'"
                  (click)="reset(list)"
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
export class WordlistsView {
  protected readonly store = inject(WordlistStore);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly form = viewChild(WordlistForm);

  protected readonly editing = signal<Wordlist | null>(null);
  protected readonly otherNames = computed(() =>
    this.store
      .lists()
      .filter((list) => list.id !== this.editing()?.id)
      .map((list) => list.name),
  );

  /** Fragt bei ungespeicherten Änderungen nach. Wahr heißt: Die Ansicht darf verlassen werden. */
  async confirmLeave(): Promise<boolean> {
    if (!this.form()?.dirty()) return true;
    return this.dialogs.confirm(
      'Änderungen verwerfen?',
      'Die Liste ist noch nicht gespeichert.',
      'Verwerfen',
    );
  }

  protected warnBeforeUnload(event: Event): void {
    if (this.form()?.dirty()) event.preventDefault();
  }

  protected create(): void {
    this.editing.set({ id: this.store.newId(), name: '', words: [] });
  }

  protected edit(list: Wordlist): void {
    this.editing.set(list);
  }

  protected save(list: Wordlist): void {
    this.store.save(list);
    this.editing.set(null);
    this.toasts.show(`„${list.name}“ ist gespeichert.`);
  }

  protected async cancel(): Promise<void> {
    if (await this.confirmLeave()) this.editing.set(null);
  }

  protected async remove(list: Wordlist): Promise<void> {
    const sure = await this.dialogs.confirm(
      'Liste löschen?',
      `„${list.name}“ wird gelöscht. Rätsel im Heft bleiben erhalten.`,
      'Löschen',
    );
    if (sure) this.store.remove(list.id);
  }

  protected async reset(list: Wordlist): Promise<void> {
    const sure = await this.dialogs.confirm(
      'Liste zurücksetzen?',
      `Deine Änderungen an „${list.name}“ gehen verloren.`,
      'Zurücksetzen',
    );
    if (sure) this.store.reset(list.id);
  }

  protected exportLists(): void {
    const json = JSON.stringify(this.store.exportFile(), null, 2);
    download(new Blob([json], { type: 'application/json' }), 'woerterlisten.json');
  }

  protected async importFile(field: HTMLInputElement): Promise<void> {
    const file = field.files?.[0];
    if (!file) return;
    try {
      await this.importText(await file.text());
    } catch (error) {
      await this.dialogs.ask({
        title: 'Import nicht möglich',
        text: `${error instanceof Error ? error.message : error} Es wurde nichts übernommen.`,
        buttons: [{ label: 'OK', value: null, primary: true }],
        escape: null,
      });
    } finally {
      field.value = ''; // sonst löst dieselbe Datei beim nächsten Mal kein Ereignis aus
    }
  }

  private async importText(text: string): Promise<void> {
    const { added, existing } = this.store.planImport(parseWordlistFile(text));
    const replace =
      existing.length > 0 &&
      (await this.dialogs.ask({
        title: 'Vorhandene Listen ersetzen?',
        text: 'Diese Listen gibt es schon mit anderem Inhalt:',
        items: existing.map((list) => list.name),
        buttons: [
          { label: 'Ersetzen', value: true },
          { label: 'Überspringen', value: false, primary: true },
        ],
        escape: false,
      }));
    const lists = replace ? [...added, ...existing] : added;
    lists.forEach((list) => this.store.save(list));
    this.toasts.show(
      lists.length === 0
        ? 'Keine Liste übernommen.'
        : `${lists.length} ${lists.length === 1 ? 'Liste' : 'Listen'} importiert.`,
    );
  }
}
