import { TestBed } from '@angular/core/testing';
import cluepools from '../../../public/data/cluepools.json';
import wordlists from '../../../public/data/wordlists.json';
import { parseWordlistFile } from '../wordlists/validation';
import { CluePool } from './cluepool';
import { CluePoolStore } from './cluepool-store';
import { checkEntries, MIN_ENTRIES, parseCluePoolFile } from './validation';

const entries = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    answer: `Wort${String.fromCharCode(97 + (i % 26))}${'x'.repeat(Math.floor(i / 26))}`,
    clue: `Frage ${i + 1}`,
  }));

describe('Fragenpools', () => {
  it.each(cluepools.pools.map((pool) => [pool.name, pool] as const))(
    'mitgelieferter Pool „%s“ erfüllt alle Regeln',
    (_, pool) => {
      const check = checkEntries(pool.entries);
      expect(check.errors.filter((e) => e.answer || e.clue)).toEqual([]);
      expect(check.entries).toEqual(pool.entries);
      expect(pool.entries.length).toBeGreaterThanOrEqual(40);
      // Mitgelieferte Antworten sind kürzer, damit sie sich gut kreuzen.
      expect(pool.entries.filter((e) => e.answer.length > 13)).toEqual([]);
    },
  );

  it('wandelt Umlaute in Antworten um und lässt Fragen, wie sie sind', () => {
    const { entries: result } = checkEntries([
      { answer: ' Brücke ', clue: '  Führt  übers Wasser ' },
    ]);
    expect(result).toEqual([{ answer: 'Bruecke', clue: 'Führt übers Wasser' }]);
  });

  it.each([
    [{ answer: 'Katze', clue: '' }, null, 'Bitte auch die Frage eingeben.'],
    [{ answer: '', clue: 'Haustier' }, 'Bitte auch die Antwort eingeben.', null],
    [{ answer: 'Rote Bete', clue: 'Gemüse' }, 'Nur Buchstaben, ohne Leer- und Bindestriche.', null],
    [{ answer: 'Ei', clue: 'Vom Huhn' }, 'Mindestens 3 Buchstaben.', null],
    [{ answer: 'A'.repeat(16), clue: 'Lang' }, 'Höchstens 15 Buchstaben.', null],
    [{ answer: 'Katze', clue: 'Ja' }, null, 'Mindestens 3 Zeichen.'],
    [{ answer: 'Katze', clue: 'x'.repeat(81) }, null, 'Höchstens 80 Zeichen.'],
    [
      { answer: 'Muenchen', clue: 'Hauptstadt München' },
      null,
      'Die Frage darf die Antwort nicht enthalten.',
    ],
  ])('meldet %o', (entry, answer, clue) => {
    expect(checkEntries([entry]).errors).toEqual([{ answer, clue }]);
  });

  it('meldet doppelte Antworten, erlaubt aber doppelte Fragen', () => {
    const { errors } = checkEntries([
      { answer: 'Ramsch', clue: 'Wenn niemand spielt' },
      { answer: 'Stock', clue: 'Wenn niemand spielt' },
      { answer: 'RAMSCH', clue: 'Noch einmal' },
    ]);
    expect(errors.map((e) => e.answer)).toEqual([null, null, 'Diese Antwort gibt es schon.']);
    expect(errors.map((e) => e.clue)).toEqual([null, null, null]);
  });

  it('zählt, wie viele Einträge fehlen, und übergeht leere Zeilen', () => {
    const check = checkEntries([...entries(3), { answer: '', clue: '' }]);
    expect(check.missing).toBe(MIN_ENTRIES - 3);
    expect(check.errors[3]).toEqual({ answer: null, clue: null });
  });

  it.each([
    ['kein JSON', '{', 'kein gültiges JSON'],
    ['Wörterlisten', JSON.stringify(wordlists), 'im Reiter „Wörterlisten“ importieren'],
    ['leere Datei', '{"version":1,"pools":[]}', 'keine Pools'],
    [
      'zu wenige Einträge',
      JSON.stringify({ version: 1, pools: [{ id: 'a', name: 'A', entries: entries(3) }] }),
      'mindestens 15',
    ],
  ])('lehnt %s ab', (_, text, message) => {
    expect(() => parseCluePoolFile(text)).toThrow(message);
  });

  it('lehnt Fragenpools im Reiter Wörterlisten ab', () => {
    expect(() => parseWordlistFile(JSON.stringify(cluepools))).toThrow(
      'im Reiter „Fragenpools“ importieren',
    );
  });

  it('Export und Import ergeben dieselben Pools', async () => {
    const supplied: CluePool[] = [{ id: 'tiere', name: 'Tiere', entries: entries(15) }];
    vi.stubGlobal('fetch', async () => ({
      ok: true,
      json: async () => ({ version: 1, pools: supplied }),
    }));
    const create = async () => {
      localStorage.clear();
      TestBed.resetTestingModule();
      const store = TestBed.inject(CluePoolStore);
      await store.load();
      return store;
    };
    const store = await create();
    store.save({ id: 'tiere', name: 'Tiere', entries: entries(16) });
    store.save({ id: 'eigene-1', name: 'Süßes', entries: entries(15) });
    const exported = JSON.stringify(store.exportFile());
    expect(store.planImport(parseCluePoolFile(exported))).toEqual({ added: [], existing: [] });

    const other = await create();
    const { added, existing } = other.planImport(parseCluePoolFile(exported));
    expect(added.map((p) => p.id)).toEqual(['eigene-1']);
    expect(existing.map((p) => p.id)).toEqual(['tiere']);
    [...added, ...existing].forEach((pool) => other.save(pool));
    expect(JSON.stringify(other.exportFile())).toBe(exported);
    expect(other.origin('tiere')).toBe('changed');
    other.reset('tiere');
    expect(other.origin('tiere')).toBe('supplied');
    vi.unstubAllGlobals();
  });
});
