import type { NamedItem } from './collection-store';
import { CollectionStore } from './collection-store';
import { DialogService } from './dialog';
import { ToastService } from './toast';

export interface ImportTexts {
  /** Einzahl und Mehrzahl, zum Beispiel „Liste“ und „Listen“. */
  one: string;
  many: string;
  /** Meldung, wenn nichts übernommen wurde, zum Beispiel „Keine Liste übernommen.“ */
  nothing: string;
}

/**
 * Liest die gewählte Datei, fragt bei vorhandenen Einträgen nach und speichert. Fehler erscheinen
 * in einem Dialog, dann wird nichts übernommen.
 */
export async function importCollection<T extends NamedItem>(
  field: HTMLInputElement,
  store: CollectionStore<T>,
  parse: (text: string) => T[],
  dialogs: DialogService,
  toasts: ToastService,
  texts: ImportTexts,
): Promise<void> {
  const file = field.files?.[0];
  if (!file) return;
  try {
    const { added, existing } = store.planImport(parse(await file.text()));
    const replace =
      existing.length > 0 &&
      (await dialogs.ask({
        title: `Vorhandene ${texts.many} ersetzen?`,
        text: `Diese ${texts.many} gibt es schon mit anderem Inhalt:`,
        items: existing.map((item) => item.name),
        buttons: [
          { label: 'Ersetzen', value: true },
          { label: 'Überspringen', value: false, primary: true },
        ],
        escape: false,
      }));
    const items = replace ? [...added, ...existing] : added;
    items.forEach((item) => store.save(item));
    toasts.show(
      items.length === 0
        ? texts.nothing
        : `${items.length} ${items.length === 1 ? texts.one : texts.many} importiert.`,
    );
  } catch (error) {
    await dialogs.ask({
      title: 'Import nicht möglich',
      text: `${error instanceof Error ? error.message : error} Es wurde nichts übernommen.`,
      buttons: [{ label: 'OK', value: null, primary: true }],
      escape: null,
    });
  } finally {
    field.value = ''; // sonst löst dieselbe Datei beim nächsten Mal kein Ereignis aus
  }
}
