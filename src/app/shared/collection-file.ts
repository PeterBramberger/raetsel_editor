import type { NamedItem } from './collection-store';

export const MAX_NAME_LENGTH = 60;

export const sameName = (a: string, b: string) =>
  a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de');

export function checkName(name: string, others: readonly string[]): string | null {
  if (name.trim() === '') return 'Bitte einen Namen eingeben.';
  if (name.trim().length > MAX_NAME_LENGTH) return `Höchstens ${MAX_NAME_LENGTH} Zeichen.`;
  if (others.some((other) => sameName(other, name))) return 'Diesen Namen gibt es schon.';
  return null;
}

/** Dateiarten des Rätsel-Editors: Schlüssel in der Datei und der Reiter, in den sie gehört. */
const FILE_KINDS: Record<string, string> = {
  lists: 'Wörterlisten',
  pools: 'Fragenpools',
};

export interface FileFormat<T extends NamedItem> {
  /** `lists` oder `pools`. */
  fileKey: keyof typeof FILE_KINDS;
  /** Für Meldungen über einen Eintrag, zum Beispiel „Liste“. */
  itemLabel: string;
  /** Mehrzahl davon, zum Beispiel „Listen“. */
  itemsLabel: string;
  isItems: (data: unknown) => data is T[];
  /** Prüft den Inhalt eines Eintrags. Gibt ihn bereinigt zurück oder wirft einen Fehler. */
  checkContent: (item: T) => T;
}

/** Liest eine exportierte Datei. Wirft einen Fehler mit verständlichem Text, wenn etwas nicht stimmt. */
export function parseCollectionFile<T extends NamedItem>(text: string, format: FileFormat<T>): T[] {
  let file: Record<string, unknown> | null;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist kein gültiges JSON.');
  }
  const wanted = FILE_KINDS[format.fileKey];
  const items = file?.[format.fileKey];
  if (file?.['version'] !== 1 || !format.isItems(items)) {
    const other = Object.keys(FILE_KINDS).find(
      (key) => key !== format.fileKey && Array.isArray(file?.[key]),
    );
    if (other) {
      throw new Error(
        `Die Datei enthält ${FILE_KINDS[other]}. Bitte im Reiter „${FILE_KINDS[other]}“ importieren.`,
      );
    }
    throw new Error(`Die Datei enthält keine ${wanted} aus dem Rätsel-Editor.`);
  }
  if (items.length === 0) throw new Error(`Die Datei enthält keine ${format.itemsLabel}.`);

  const ids = new Set<string>();
  const names: string[] = [];
  return items.map((item) => {
    const label = `${format.itemLabel} „${item.name}“`;
    const nameError = checkName(item.name, names);
    if (nameError) throw new Error(`${label}: ${nameError}`);
    if (item.id === '' || ids.has(item.id)) {
      throw new Error(`${label}: Die Kennung fehlt oder ist doppelt.`);
    }
    ids.add(item.id);
    names.push(item.name);
    return { ...format.checkContent(item), name: item.name.trim() };
  });
}
