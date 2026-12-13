import { TestBed } from '@angular/core/testing';
import { checkName, checkWords, normalizeWord, parseWordlistFile } from './validation';
import { Wordlist } from './wordlist';
import { WordlistStore } from './wordlist-store';

const TEN = [
  'Ahorn',
  'Birke',
  'Eiche',
  'Fichte',
  'Kiefer',
  'Linde',
  'Pappel',
  'Tanne',
  'Ulme',
  'Weide',
];
const file = (lists: unknown) => JSON.stringify({ version: 1, lists });

describe('Wörter prüfen', () => {
  it('wandelt Umlaute um', () => {
    expect(normalizeWord('  Süße   Äpfel ')).toBe('Suesse Aepfel');
    expect(normalizeWord('ÖL')).toBe('OEL');
    expect(normalizeWord('GRÜN')).toBe('GRUEN');
  });

  it('meldet jeden Fehler am passenden Feld', () => {
    const { words, errors, missing } = checkWords([
      'Küche',
      '',
      'Kueche',
      'H2O',
      'A',
      'x'.repeat(26),
      'Baden-Baden',
      'x'.repeat(25),
    ]);
    expect(words).toEqual(['Kueche', 'Baden-Baden', 'x'.repeat(25)]);
    expect(errors).toEqual([
      null,
      null,
      'Dieses Wort gibt es schon.',
      'Nur Buchstaben, Leer- und Bindestriche sind erlaubt.',
      'Mindestens 2 Buchstaben.',
      'Höchstens 25 Buchstaben.',
      null,
      null,
    ]);
    expect(missing).toBe(7);
  });

  it('prüft den Namen', () => {
    expect(checkName(' ', [])).toContain('eingeben');
    expect(checkName('pilze ', ['Pilze'])).toContain('gibt es schon');
    expect(checkName('Bäume', ['Pilze'])).toBeNull();
  });
});

describe('Import', () => {
  it.each([
    ['{', 'kein gültiges JSON'],
    ['null', 'keine Wörterlisten'],
    [JSON.stringify({ version: 2, lists: [] }), 'keine Wörterlisten'],
    [file([]), 'keine Listen'],
    [file([{ id: 'a', name: 'A', words: TEN.slice(1) }]), 'mindestens 10'],
    [file([{ id: 'a', name: 'A', words: [...TEN, 'H2O'] }]), 'H2O'],
    [
      file([
        { id: 'a', name: 'A', words: TEN },
        { id: 'a', name: 'B', words: TEN },
      ]),
      'ist doppelt',
    ],
    [
      file([
        { id: 'a', name: 'A', words: TEN },
        { id: 'b', name: 'a', words: TEN },
      ]),
      'gibt es schon',
    ],
  ])('lehnt %s ab', (text, message) => {
    expect(() => parseWordlistFile(text)).toThrow(message);
  });

  it('Export und Import ergeben dieselben Listen', async () => {
    const supplied: Wordlist[] = [{ id: 'baeume', name: 'Bäume', words: TEN }];
    vi.stubGlobal('fetch', async () => ({
      ok: true,
      json: async () => ({ version: 1, lists: supplied }),
    }));
    const create = async () => {
      localStorage.clear();
      TestBed.resetTestingModule();
      const store = TestBed.inject(WordlistStore);
      await store.load();
      return store;
    };
    const store = await create();
    store.save({ id: 'baeume', name: 'Bäume', words: [...TEN, 'Buche'] });
    store.save({ id: 'eigene-1', name: 'Süßes', words: TEN });
    const exported = JSON.stringify(store.exportFile());
    expect(store.planImport(parseWordlistFile(exported))).toEqual({ added: [], existing: [] });

    const other = await create();
    const { added, existing } = other.planImport(parseWordlistFile(exported));
    expect(added.map((l) => l.id)).toEqual(['eigene-1']);
    expect(existing.map((l) => l.id)).toEqual(['baeume']);
    [...added, ...existing].forEach((list) => other.save(list));
    expect(JSON.stringify(other.exportFile())).toBe(exported);
    expect(other.origin('baeume')).toBe('changed');
    vi.unstubAllGlobals();
  });
});
