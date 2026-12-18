import { parseCollectionFile } from '../shared/collection-file';
import { normalizeWord } from '../wordlists/validation';
import { ClueEntry } from '../puzzles/puzzle';
import { CluePool } from './cluepool';

export const MIN_ENTRIES = 15;
export const MIN_ANSWER = 3;
export const MAX_ANSWER = 15;
export const MIN_CLUE = 3;
export const MAX_CLUE = 80;

export interface EntryErrors {
  answer: string | null;
  clue: string | null;
}

export interface EntriesCheck {
  /** Gültige Einträge, Antworten in Speicherschreibweise. */
  entries: ClueEntry[];
  /** Fehler je Zeile. */
  errors: EntryErrors[];
  /** So viele Einträge fehlen bis zur Mindestanzahl. */
  missing: number;
}

export function checkEntries(rows: readonly ClueEntry[]): EntriesCheck {
  const entries: ClueEntry[] = [];
  const seen = new Set<string>();
  const errors = rows.map((row): EntryErrors => {
    const answer = normalizeWord(row.answer);
    const clue = row.clue.trim().replace(/\s+/g, ' ');
    if (answer === '' && clue === '') return { answer: null, clue: null };
    const result: EntryErrors = {
      answer: checkAnswer(answer, seen),
      clue: checkClue(clue, answer),
    };
    if (!result.answer && !result.clue) {
      seen.add(answer.toLowerCase());
      entries.push({ answer, clue });
    }
    return result;
  });
  return { entries, errors, missing: Math.max(0, MIN_ENTRIES - entries.length) };
}

function checkAnswer(answer: string, seen: ReadonlySet<string>): string | null {
  if (answer === '') return 'Bitte auch die Antwort eingeben.';
  if (!/^[A-Za-z]+$/.test(answer)) return 'Nur Buchstaben, ohne Leer- und Bindestriche.';
  if (answer.length < MIN_ANSWER) return `Mindestens ${MIN_ANSWER} Buchstaben.`;
  if (answer.length > MAX_ANSWER) return `Höchstens ${MAX_ANSWER} Buchstaben.`;
  if (seen.has(answer.toLowerCase())) return 'Diese Antwort gibt es schon.';
  return null;
}

function checkClue(clue: string, answer: string): string | null {
  if (clue === '') return 'Bitte auch die Frage eingeben.';
  if (clue.length < MIN_CLUE) return `Mindestens ${MIN_CLUE} Zeichen.`;
  if (clue.length > MAX_CLUE) return `Höchstens ${MAX_CLUE} Zeichen.`;
  // Auch mit Umlaut verraten: „München“ in der Frage enthält „Muenchen“.
  if (answer !== '' && normalizeWord(clue).toLowerCase().includes(answer.toLowerCase())) {
    return 'Die Frage darf die Antwort nicht enthalten.';
  }
  return null;
}

export function isCluePools(data: unknown): data is CluePool[] {
  return (
    Array.isArray(data) &&
    data.every(
      (pool) =>
        typeof pool?.id === 'string' &&
        typeof pool.name === 'string' &&
        Array.isArray(pool.entries) &&
        pool.entries.every(
          (entry: ClueEntry | null) =>
            typeof entry?.answer === 'string' && typeof entry.clue === 'string',
        ),
    )
  );
}

/** Liest eine exportierte Datei. Wirft einen Fehler mit verständlichem Text, wenn etwas nicht stimmt. */
export function parseCluePoolFile(text: string): CluePool[] {
  return parseCollectionFile(text, {
    fileKey: 'pools',
    itemLabel: 'Pool',
    itemsLabel: 'Pools',
    isItems: isCluePools,
    checkContent: ({ id, name, entries }) => {
      const check = checkEntries(entries);
      const index = check.errors.findIndex((e) => e.answer || e.clue);
      if (index >= 0) {
        const { answer, clue } = check.errors[index];
        throw new Error(`Pool „${name}“, Antwort „${entries[index].answer}“: ${answer ?? clue}`);
      }
      if (check.missing > 0) {
        throw new Error(
          `Pool „${name}“: Es fehlen Einträge, mindestens ${MIN_ENTRIES} sind nötig.`,
        );
      }
      return { id, name, entries: check.entries };
    },
  });
}
