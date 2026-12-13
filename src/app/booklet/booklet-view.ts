import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { afterNextRender, Component, ElementRef, inject, Injector, signal } from '@angular/core';
import { createBookletBlob, pdfFileName } from '../pdf/export-booklet';
import { PuzzleMaker } from '../puzzle-editor/puzzle-maker';
import { describePuzzle } from '../puzzles/create-puzzle';
import { DialogService } from '../shared/dialog';
import { download } from '../shared/download';
import { ToastService } from '../shared/toast';
import { BookletEntry, BookletStore } from './booklet-store';

@Component({
  selector: 'app-booklet-view',
  imports: [CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './booklet-view.html',
  styleUrl: './booklet-view.css',
})
export class BookletView {
  protected readonly store = inject(BookletStore);
  private readonly dialogs = inject(DialogService);
  private readonly maker = inject(PuzzleMaker);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly describe = describePuzzle;
  protected readonly creatingPdf = signal(false);
  protected readonly pdfError = signal(false);

  protected drop(event: CdkDragDrop<unknown>): void {
    this.store.move(event.previousIndex, event.currentIndex);
  }

  protected move(index: number, step: -1 | 1): void {
    const target = index + step;
    this.store.move(index, target);
    // Der Fokus wandert mit. Am Rand ist der Knopf gesperrt, dann bekommt ihn der andere.
    afterNextRender(
      () => {
        const row = this.host.querySelectorAll('li')[target];
        const [up, down] = row?.querySelectorAll<HTMLButtonElement>('[data-move]') ?? [];
        const [wanted, other] = step < 0 ? [up, down] : [down, up];
        (wanted?.disabled ? other : wanted)?.focus();
      },
      { injector: this.injector },
    );
  }

  protected async reroll({ puzzle, settings }: BookletEntry): Promise<void> {
    const created = await this.maker.create(settings, puzzle.title, 1);
    if (created.puzzles.length === 0) {
      this.toasts.show('Es ließ sich kein neues Rätsel erstellen, das alte bleibt.');
      return;
    }
    this.store.replace(puzzle.id, { puzzle: created.puzzles[0], settings: created.settings });
    this.toasts.show(`„${puzzle.title}“ ist neu gewürfelt.`);
  }

  protected remove(entry: BookletEntry, index: number): void {
    this.store.remove(index);
    this.toasts.show(`„${entry.puzzle.title}“ ist entfernt.`, {
      label: 'Rückgängig',
      run: () => this.store.insert(entry, index),
    });
  }

  protected async clear(): Promise<void> {
    const count = this.store.booklet().entries.length;
    const sure = await this.dialogs.confirm(
      'Heft leeren?',
      count === 1 ? 'Das Rätsel wird entfernt.' : `Alle ${count} Rätsel werden entfernt.`,
      'Heft leeren',
    );
    if (!sure) return;
    this.store.clear();
    this.toasts.close(); // ein altes „Rückgängig“ würde sonst ein einzelnes Rätsel zurückholen
  }

  protected async downloadPdf(): Promise<void> {
    this.creatingPdf.set(true);
    this.pdfError.set(false);
    try {
      const { title, withSolutions, entries } = this.store.booklet();
      const puzzles = entries.map((entry) => entry.puzzle);
      download(await createBookletBlob({ title, withSolutions, puzzles }), pdfFileName(title));
    } catch (error) {
      console.error('PDF konnte nicht erstellt werden.', error);
      this.pdfError.set(true);
    } finally {
      this.creatingPdf.set(false);
    }
  }
}
