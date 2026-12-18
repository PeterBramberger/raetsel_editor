import { Component, inject, signal, viewChild } from '@angular/core';
import { BookletStore } from './booklet/booklet-store';
import { BookletView } from './booklet/booklet-view';
import { CluePoolStore } from './cluepools/cluepool-store';
import { CluePoolsView } from './cluepools/cluepools-view';
import { PuzzleEditor } from './puzzle-editor/puzzle-editor';
import { Dialog } from './shared/dialog';
import { BrowserStorage } from './shared/storage';
import { ToastView } from './shared/toast';
import { WordlistStore } from './wordlists/wordlist-store';
import { WordlistsView } from './wordlists/wordlists-view';

type View = 'puzzle' | 'booklet' | 'wordlists' | 'cluepools';

@Component({
  imports: [BookletView, CluePoolsView, Dialog, PuzzleEditor, ToastView, WordlistsView],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly wordlists = inject(WordlistStore);
  protected readonly booklet = inject(BookletStore).booklet;
  protected readonly problems = inject(BrowserStorage).problems;
  private readonly cluePools = inject(CluePoolStore);
  private readonly wordlistsView = viewChild(WordlistsView);
  private readonly cluePoolsView = viewChild(CluePoolsView);

  protected readonly view = signal<View>('puzzle');

  constructor() {
    void this.wordlists.load();
    void this.cluePools.load();
  }

  protected async show(view: View): Promise<void> {
    if (view === this.view()) return;
    const editor = this.wordlistsView() ?? this.cluePoolsView();
    if ((await editor?.confirmLeave()) === false) return;
    this.view.set(view);
  }
}
