import { toGridText } from '../puzzles/grid-text';
import { parseCollectionFile } from '../shared/collection-file';

export { checkName, MAX_NAME_LENGTH, sameName } from '../shared/collection-file';
import { Wordlist } from './wordlist';

export const MIN_WORDS = 10;
const MIN_LETTERS = 2;
const MAX_LETTERS = 25;

/** „Küche“ wird „Kueche“, „ÖL“ wird „OEL“. */
export function normalizeWord(raw: string): string {
  return raw
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[ÄÖÜ](?=\p{Lu})|(?<=\p{Lu})[ÄÖÜ]/gu, (c) => ({ Ä: 'AE', Ö: 'OE', Ü: 'UE' })[c]!)
    .replace(
      /[äöüÄÖÜßẞ]/g,
      (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss', ẞ: 'SS' })[c]!,
    );
}

export interface WordsCheck {
  /** Gültige Wörter in Speicherschreibweise. */
  words: string[];
  /** Fehler je Eingabefeld, `null` wenn in Ordnung oder leer. */
  errors: (string | null)[];
  /** So viele Wörter fehlen bis zur Mindestanzahl. */
  missing: number;
}

export function checkWords(raw: readonly string[]): WordsCheck {
  const words: string[] = [];
  const seen = new Set<string>();
  const errors = raw.map((value) => {
    const word = normalizeWord(value);
    if (word === '') return null;
    if (!/^[A-Za-z -]+$/.test(word)) return 'Nur Buchstaben, Leer- und Bindestriche sind erlaubt.';
    const text = toGridText(word);
    if (text.length < MIN_LETTERS) return `Mindestens ${MIN_LETTERS} Buchstaben.`;
    if (text.length > MAX_LETTERS) return `Höchstens ${MAX_LETTERS} Buchstaben.`;
    if (seen.has(text)) return 'Dieses Wort gibt es schon.';
    seen.add(text);
    words.push(word);
    return null;
  });
  return { words, errors, missing: Math.max(0, MIN_WORDS - words.length) };
}

export function isWordlists(data: unknown): data is Wordlist[] {
  return (
    Array.isArray(data) &&
    data.every(
      (list) =>
        typeof list?.id === 'string' &&
        typeof list.name === 'string' &&
        Array.isArray(list.words) &&
        list.words.every((word: unknown) => typeof word === 'string'),
    )
  );
}

/** Liest eine exportierte Datei. Wirft einen Fehler mit verständlichem Text, wenn etwas nicht stimmt. */
export function parseWordlistFile(text: string): Wordlist[] {
  return parseCollectionFile(text, {
    fileKey: 'lists',
    itemLabel: 'Liste',
    itemsLabel: 'Listen',
    isItems: isWordlists,
    checkContent: ({ id, name, words }) => {
      const check = checkWords(words);
      const index = check.errors.findIndex((error) => error !== null);
      if (index >= 0)
        throw new Error(`Liste „${name}“, Wort „${words[index]}“: ${check.errors[index]}`);
      if (check.missing > 0) {
        throw new Error(`Liste „${name}“: Es fehlen Wörter, mindestens ${MIN_WORDS} sind nötig.`);
      }
      return { id, name, words: check.words };
    },
  });
}
