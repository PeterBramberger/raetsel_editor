import { TestBed } from '@angular/core/testing';
import cluepools from '../../public/data/cluepools.json';
import wordlists from '../../public/data/wordlists.json';
import { App } from './app';

// jsdom kennt showModal und close nicht in allen Versionen.
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute('open');
};

const LONG = ['Selbstverwirklichung', 'Sehenswuerdigkeiten'];
const TEST_LISTS = [
  ...wordlists.lists.slice(0, 2),
  { id: 'lang', name: 'Lang', words: [...LONG, 'Wald', 'Moos', 'Pilz'] },
  { id: 'zu-lang', name: 'Riesig', words: ['A'.repeat(26), 'Wald'] },
];

async function start(
  fetchResult: () => Promise<unknown> = async () => ({ version: 1, lists: TEST_LISTS }),
) {
  const pools = async () => ({ version: 1, pools: cluepools.pools.slice(0, 1) });
  vi.stubGlobal('fetch', async (url: string) => ({
    ok: true,
    json: url.includes('cluepools') ? pools : fetchResult,
  }));
  const fixture = TestBed.createComponent(App);
  const root: HTMLElement = fixture.nativeElement;
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    }
  };
  await settle();

  const visible = (element: Element) => !element.closest('[hidden]');
  const button = (name: string) => {
    const found = [...root.querySelectorAll('button')].find(
      (b) => visible(b) && (b.getAttribute('aria-label') ?? b.textContent).trim() === name,
    );
    if (!found) throw new Error(`Knopf „${name}“ fehlt`);
    return found;
  };
  const click = async (name: string) => {
    button(name).click();
    await settle();
  };
  const fill = async (field: HTMLInputElement | HTMLSelectElement, value: string) => {
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change'));
    await settle();
  };
  const one = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const all = <T extends HTMLElement>(selector: string) => [...root.querySelectorAll<T>(selector)];
  const text = (selector: string) => all(selector).map((e) => e.textContent.trim());
  const grid = () => text('.grid span').join('');
  return { root, settle, button, click, fill, one, all, text, grid };
}

type Page = Awaited<ReturnType<typeof start>>;
const selectList = (page: Page, id: string) => page.fill(page.one<HTMLSelectElement>('select'), id);
const selectSize = async (page: Page, index: number) => {
  page.all<HTMLInputElement>('input[name=size]')[index].click();
  await page.settle();
};
const selectKind = async (page: Page, index: number) => {
  page.all<HTMLInputElement>('input[name=kind]')[index].click();
  await page.settle();
};
const storedEntries = () =>
  JSON.parse(localStorage.getItem('raetsel-editor.booklet')!).data.entries;
const countField = (page: Page) => page.one<HTMLInputElement>('.settings input[type=number]');
const amountField = (page: Page) => page.one<HTMLInputElement>('.add input');
const bookletRows = (page: Page) => page.text('app-booklet-view li .name');

describe('App', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  describe('Rätsel', () => {
    it('zeigt beim Start ein 25×25-Rätsel mit 20 Wörtern', async () => {
      const page = await start();
      expect(page.grid()).toMatch(/^[A-Z]{625}$/);
      expect(page.all('app-puzzle-preview li')).toHaveLength(20);
    });

    it('setzt bei Größenwechsel die Wortanzahl und hakt bei Listenwechsel alles an', async () => {
      const page = await start();
      await selectSize(page, 0);
      expect(countField(page).value).toBe('10');
      expect(page.grid()).toHaveLength(225);

      await page.click('Keine');
      expect(page.text('app-puzzle-editor')[0]).toContain('mindestens ein Wort');
      await selectList(page, TEST_LISTS[1].id);
      const boxes = page.all<HTMLInputElement>('.words input');
      expect(boxes).toHaveLength(TEST_LISTS[1].words.length);
      expect(boxes.every((box) => box.checked)).toBe(true);
    });

    it('lässt abgewählte Wörter weg und senkt die Anzahl mit', async () => {
      const page = await start();
      const boxes = page.all<HTMLInputElement>('.words input');
      for (const box of boxes.slice(0, 15)) box.click();
      await page.settle();
      const allowed = TEST_LISTS[0].words.slice(15);
      expect(Number(countField(page).value)).toBe(allowed.length);
      for (let i = 0; i < 5; i++) {
        await page.click('Neu würfeln');
        expect(page.text('app-puzzle-preview li').every((w) => allowed.includes(w))).toBe(true);
      }
    });

    it('begrenzt die Wortanzahl und zeigt den übernommenen Wert', async () => {
      const page = await start();
      await page.fill(countField(page), '999');
      expect(countField(page).value).toBe(String(TEST_LISTS[0].words.length));
      await page.fill(countField(page), '');
      expect(countField(page).value).toBe(String(TEST_LISTS[0].words.length));
      await page.fill(countField(page), '-3');
      expect(countField(page).value).toBe('1');
    });

    it('blendet die Lösung ein, ohne das Gitter zu ändern', async () => {
      const page = await start();
      const before = page.grid();
      expect(page.all('.solution')).toHaveLength(0);
      page.one<HTMLInputElement>('.actions input[type=checkbox]').click();
      await page.settle();
      expect(page.all('.solution').length).toBeGreaterThan(50);
      expect(page.grid()).toBe(before);
    });

    it('Popup: vergrößert auf die kleinste passende Größe und behält die Anzahl', async () => {
      const page = await start();
      await selectList(page, 'lang');
      await selectSize(page, 0);
      expect(page.text('dialog li').sort()).toEqual([...LONG].sort());
      await page.click('Auf 20×20 vergrößern');
      expect(page.grid()).toHaveLength(400);
      expect(page.all('app-puzzle-preview li')).toHaveLength(5);
      expect(page.one('dialog').hasAttribute('open')).toBe(false);
    });

    it('Popup: erstellt ohne die Wörter, auch bei Esc, und fragt nicht erneut', async () => {
      const page = await start();
      await selectList(page, 'lang');
      await selectSize(page, 0);
      page.one('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
      await page.settle();
      expect(page.one('dialog').hasAttribute('open')).toBe(false);
      expect(page.text('app-puzzle-preview li').sort()).toEqual(['Moos', 'Pilz', 'Wald']);
      await page.click('Heft (0)');
      await page.click('Rätsel');
      expect(page.one('dialog').hasAttribute('open')).toBe(false);
    });

    it('Popup: bietet kein Vergrößern an, wenn es nicht hilft', async () => {
      const page = await start();
      await selectList(page, 'zu-lang');
      expect(page.text('dialog button')).toEqual(['Ohne diese Wörter erstellen']);
      expect(page.text('dialog p')[0]).toContain('Auch ein größeres Gitter reicht dafür nicht');
    });

    it('meldet einen Ladefehler und lädt auf Wunsch erneut', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      let fail = true;
      const page = await start(async () => {
        if (fail) throw new Error('offline');
        return { version: 1, lists: TEST_LISTS };
      });
      expect(page.text('[role=alert]')[0]).toContain('konnten nicht geladen werden');
      fail = false;
      await page.click('Erneut versuchen');
      expect(page.grid()).toHaveLength(625);
    });
  });

  describe('Zahlensuche', () => {
    const fields = (page: Page) => page.all<HTMLInputElement>('.settings input[type=number]');

    it('zeigt 10×10 mit 10 Zahlen und setzt bei Größenwechsel die Anzahl', async () => {
      const page = await start();
      await selectKind(page, 1);
      expect(page.grid()).toMatch(/^\d{100}$/);
      expect(page.text('app-puzzle-preview h2, app-puzzle-preview h3')).toEqual([
        'Zahlensuche',
        'Lösungszahlen',
      ]);
      expect(page.text('app-puzzle-preview li').every((n) => /^\d{2,4}$/.test(n))).toBe(true);
      await selectSize(page, 0);
      expect(page.grid()).toHaveLength(36);
      expect(fields(page)[0].value).toBe('5');
    });

    it('hält kürzeste und längste Zahl in den Grenzen und in der richtigen Reihenfolge', async () => {
      const page = await start();
      await selectKind(page, 1);
      await page.fill(fields(page)[1], '9');
      expect(fields(page).map((f) => f.value)).toEqual(['10', '6', '6']);
      await page.fill(fields(page)[2], '1');
      expect(fields(page).map((f) => f.value)).toEqual(['10', '2', '2']);
    });

    it('zeigt bei unmöglichen Einstellungen einen Hinweis statt eines Rätsels', async () => {
      const page = await start();
      await selectKind(page, 1);
      await page.fill(fields(page)[2], '2');
      await page.fill(fields(page)[0], '30');
      expect(page.text('app-puzzle-editor')[0]).toContain('Mit so kurzen Zahlen geht das nicht');
      expect(page.one('dialog').hasAttribute('open')).toBe(false);
    });
  });

  it('Punkteraster: zeigt beide Raster, aber keinen Schalter für die Lösung', async () => {
    const page = await start();
    await selectKind(page, 2);
    expect(page.all('svg')).toHaveLength(2);
    expect(page.all('svg circle')).toHaveLength(2 * 49);
    expect(page.all('svg line')).toHaveLength(14);
    expect(page.all('.actions input[type=checkbox]')).toHaveLength(0);
    page.all<HTMLInputElement>('input[name=level]')[2].click();
    await page.settle();
    expect(page.all('svg line')).toHaveLength(22);
  });

  it('behält die Wörter-Einstellungen beim Wechsel der Rätselart', async () => {
    const page = await start();
    await page.fill(countField(page), '7');
    await selectKind(page, 2);
    await selectKind(page, 0);
    expect(countField(page).value).toBe('7');
  });

  describe('Heft', () => {
    it('nimmt alle drei Arten auf, würfelt sie neu und lädt sie wieder', async () => {
      const page = await start();
      for (const kind of [0, 1, 2]) {
        await selectKind(page, kind);
        await page.click('Ins Heft legen');
      }
      await page.click('Heft (3)');
      expect(page.text('app-booklet-view li .hint')).toEqual([
        '25×25, 20 Wörter',
        '10×10, 10 Zahlen',
        '7×7 Punkte, 14 Linien',
      ]);
      const before = storedEntries();
      for (const row of [1, 2, 3]) await page.click(`Rätsel ${row} neu würfeln`);
      const after = storedEntries();
      expect(after.map((e: any) => e.settings)).toEqual(before.map((e: any) => e.settings));
      after.forEach((e: any, i: number) => expect(e.puzzle).not.toEqual(before[i].puzzle));

      TestBed.resetTestingModule();
      const again = await start();
      await again.click('Heft (3)');
      expect(bookletRows(again).slice(1)).toEqual(['Zahlensuche', 'Punkteraster']);
    });

    it('liest Hefte aus der Version ohne Zahlensuche', async () => {
      const page = await start();
      await page.click('Ins Heft legen');
      const stored = JSON.parse(localStorage.getItem('raetsel-editor.booklet')!);
      delete stored.data.entries[0].settings.type;
      localStorage.setItem('raetsel-editor.booklet', JSON.stringify(stored));

      TestBed.resetTestingModule();
      const again = await start();
      await again.click('Heft (1)');
      await again.click('Rätsel 1 neu würfeln');
      expect(storedEntries()[0].settings.type).toBe('word-search');
      expect(storedEntries()[0].puzzle.grid).not.toEqual(stored.data.entries[0].puzzle.grid);
    });

    it('legt genau die Vorschau hinein und zeigt danach ein neues Rätsel', async () => {
      const page = await start();
      const before = page.grid();
      await page.click('Ins Heft legen');
      const stored = JSON.parse(localStorage.getItem('raetsel-editor.booklet')!).data;
      expect(stored.entries[0].puzzle.grid.flat().join('')).toBe(before);
      expect(page.grid()).not.toBe(before);
    });

    it('legt mehrere verschiedene hinein und fragt bei unpassenden Wörtern nur einmal', async () => {
      const page = await start();
      await selectList(page, 'lang');
      await selectSize(page, 0);
      await page.click('Ohne diese Wörter erstellen');
      await page.fill(amountField(page), '4');
      await page.click('Ins Heft legen');
      await page.click('Auf 20×20 vergrößern');
      const { entries } = JSON.parse(localStorage.getItem('raetsel-editor.booklet')!).data;
      expect(entries).toHaveLength(4);
      expect(entries.every((e: any) => e.puzzle.grid.length === 20 && e.settings.size === 20)).toBe(
        true,
      );
      expect(new Set(entries.map((e: any) => e.puzzle.grid.flat().join(''))).size).toBe(4);
    });

    it('sortiert per Knopf um, entfernt mit Rückgängig und würfelt an derselben Stelle neu', async () => {
      const page = await start();
      const names = TEST_LISTS.slice(0, 3).map((l) => l.name);
      for (const list of TEST_LISTS.slice(0, 3)) {
        await selectList(page, list.id);
        await page.click('Ins Heft legen');
      }
      await page.click('Heft (3)');
      expect(bookletRows(page)).toEqual(names);

      await page.click('Rätsel 3 nach oben');
      const moved = [names[0], names[2], names[1]];
      expect(bookletRows(page)).toEqual(moved);

      await page.click('Rätsel 2 entfernen');
      expect(bookletRows(page)).toEqual([names[0], names[1]]);
      await page.click('Rückgängig');
      expect(bookletRows(page)).toEqual(moved);

      const load = () => JSON.parse(localStorage.getItem('raetsel-editor.booklet')!).data.entries;
      const before = load();
      await page.click('Rätsel 2 neu würfeln');
      const after = load();
      expect(after[1].settings).toEqual(before[1].settings);
      expect(after[1].puzzle.grid).not.toEqual(before[1].puzzle.grid);
      expect([after[0], after[2]]).toEqual([before[0], before[2]]);
    });

    it('leert erst nach Rückfrage', async () => {
      const page = await start();
      await page.click('Ins Heft legen');
      await page.click('Heft (1)');
      expect(page.button('PDF herunterladen').disabled).toBe(false);
      await page.click('Heft leeren');
      await page.click('Abbrechen');
      expect(bookletRows(page)).toHaveLength(1);
      await page.click('Heft leeren');
      page.all<HTMLButtonElement>('dialog button')[0].click();
      await page.settle();
      expect(bookletRows(page)).toHaveLength(0);
      expect(page.button('PDF herunterladen').disabled).toBe(true);
    });
  });

  describe('Wörterlisten', () => {
    const words = (page: Page) => page.all<HTMLInputElement>('[data-field=word]');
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

    async function createList(page: Page, name: string) {
      await page.click('Wörterlisten');
      await page.click('Neue Liste');
      await page.fill(page.one<HTMLInputElement>('[data-field=name]'), name);
      for (const [i, word] of TEN.entries()) await page.fill(words(page)[i], word);
      await page.click('Speichern');
    }

    it('zeigt bei neuen Listen 10 Felder, das Plus ergänzt eines', async () => {
      const page = await start();
      await page.click('Wörterlisten');
      await page.click('Neue Liste');
      expect(words(page)).toHaveLength(10);
      await page.click('+ Wort hinzufügen');
      expect(words(page)).toHaveLength(11);
      words(page)[10].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await page.settle();
      expect(words(page)).toHaveLength(12);
      await page.fill(words(page)[0], 'Ahorn');
      await page.click('Speichern');
      expect(page.text('form')[0]).toContain('Noch 9 Wörter bis zum Speichern.');
      expect(page.text('#name-error')).toEqual(['Bitte einen Namen eingeben.']);
    });

    it('speichert eine eigene Liste, die nach Neustart noch da ist', async () => {
      const page = await start();
      await createList(page, 'Bäume im Garten');
      expect(page.text('app-wordlists-view li .name')[0]).toBe('Bäume im Garten');
      TestBed.resetTestingModule();
      const again = await start();
      expect(again.text('option')).toContain('Bäume im Garten');
    });

    it('ändert mitgelieferte Listen, lässt das Heft unberührt und setzt zurück', async () => {
      const page = await start();
      await page.click('Ins Heft legen');
      const booklet = localStorage.getItem('raetsel-editor.booklet');
      const { name, words: original } = TEST_LISTS[0];
      await page.click('Wörterlisten');
      await page.click(`${name} bearbeiten`);
      expect(words(page)).toHaveLength(original.length + 1);
      await page.fill(words(page)[original.length], 'Küchenöfen');
      await page.click('Speichern');
      expect(page.text('app-wordlists-view li')[1]).toContain('geändert');
      await page.click('Rätsel');
      expect(page.text('.words label')).toContain('Kuechenoefen');
      expect(localStorage.getItem('raetsel-editor.booklet')).toBe(booklet);

      await page.click('Wörterlisten');
      await page.click(`${name} zurücksetzen`);
      await page.click('Zurücksetzen');
      await page.click('Rätsel');
      expect(page.text('.words label')).toEqual(original);
    });

    it('fragt beim Verlassen mit ungespeicherten Änderungen', async () => {
      const page = await start();
      await page.click('Wörterlisten');
      await page.click('Neue Liste');
      await page.fill(words(page)[0], 'Ahorn');
      await page.click('Rätsel');
      page.all<HTMLButtonElement>('dialog button')[1].click();
      await page.settle();
      expect(words(page)[0].value).toBe('Ahorn');
      await page.click('Rätsel');
      await page.click('Verwerfen');
      expect(words(page)).toHaveLength(0);
    });
  });

  it('Kreuzworträtsel: zeigt Fragen und Lösungswort und legt es ins Heft', async () => {
    const page = await start();
    await selectKind(page, 4);
    expect(page.text('app-crossword-preview h2')).toEqual(['Bayern']);
    expect(page.text('app-crossword-preview h3')).toEqual([
      'Lösungswort',
      'Waagerecht',
      'Senkrecht',
    ]);
    expect(page.all('app-crossword-preview .clues li')).toHaveLength(12);
    expect(page.all('app-crossword-preview .grid b')).toHaveLength(0);
    page.one<HTMLInputElement>('.actions input[type=checkbox]').click();
    await page.settle();
    expect(page.all('app-crossword-preview .grid b').length).toBeGreaterThan(12);

    const box = page.all<HTMLInputElement>('.settings input[type=checkbox]')[0];
    box.click();
    await page.settle();
    expect(page.text('app-crossword-preview h3')).toEqual(['Waagerecht', 'Senkrecht']);

    await page.click('Ins Heft legen');
    expect(storedEntries()[0].puzzle.type).toBe('crossword');
    expect(storedEntries()[0].settings.entries).toHaveLength(cluepools.pools[0].entries.length);
    TestBed.resetTestingModule();
    const again = await start();
    await again.click('Heft (1)');
    expect(again.text('app-booklet-view li .hint')[0]).toMatch(/^\d+×\d+, 12 Fragen$/);
  });

  it('erklärt jede Rätselart in einem Infokästchen', async () => {
    const page = await start();
    const infos = page.all('.kind .info');
    expect(infos).toHaveLength(5);
    expect(infos[3].getAttribute('aria-label')).toContain('Trage die Ziffern 1 bis 9');
    expect(page.text('.kind .tooltip')[4]).toContain('Lösungswort');
  });

  describe('Fragenpools', () => {
    const answers = (page: Page) => page.all<HTMLInputElement>('[data-field=answer]');
    const clues = (page: Page) => page.all<HTMLInputElement>('[data-field=clue]');

    it('zeigt die mitgelieferten Pools', async () => {
      const page = await start();
      await page.click('Fragenpools');
      expect(page.text('app-cluepools-view li .name')).toContain('Bayern');
    });

    it('zeigt bei neuen Pools 15 Zeilen, das Plus und Enter ergänzen eine', async () => {
      const page = await start();
      await page.click('Fragenpools');
      await page.click('Neuer Pool');
      expect(answers(page)).toHaveLength(15);
      await page.click('+ Eintrag hinzufügen');
      expect(answers(page)).toHaveLength(16);
      clues(page)[15].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await page.settle();
      expect(answers(page)).toHaveLength(17);

      await page.fill(answers(page)[0], 'Katze');
      await page.fill(answers(page)[1], 'Igel');
      await page.fill(clues(page)[1], 'Hat Stacheln');
      await page.click('Speichern');
      expect(page.text('form')[0]).toContain('Noch 14 Einträge bis zum Speichern.');
      expect(page.text('#pool-name-error')).toEqual(['Bitte einen Namen eingeben.']);
      expect(page.text('form .error').filter(Boolean)).toContain('Bitte auch die Frage eingeben.');
    });

    it('speichert einen eigenen Pool, der nach Neustart noch da ist', async () => {
      const page = await start();
      await page.click('Fragenpools');
      await page.click('Neuer Pool');
      await page.fill(page.one<HTMLInputElement>('[data-field=name]'), 'Tiere');
      for (let i = 0; i < 15; i++) {
        await page.fill(answers(page)[i], `Tier${String.fromCharCode(97 + i)}`);
        await page.fill(clues(page)[i], `Frage Nummer ${i + 1}`);
      }
      await page.click('Speichern');
      expect(page.text('app-cluepools-view li .name')[0]).toBe('Tiere');
      TestBed.resetTestingModule();
      const again = await start();
      await again.click('Fragenpools');
      expect(again.text('app-cluepools-view li .name')).toContain('Tiere');
    });

    it('fragt beim Verlassen mit ungespeicherten Änderungen', async () => {
      const page = await start();
      await page.click('Fragenpools');
      await page.click('Neuer Pool');
      await page.fill(answers(page)[0], 'Katze');
      await page.click('Rätsel');
      await page.click('Verwerfen');
      expect(answers(page)).toHaveLength(0);
    });
  });

  it('überschreibt unlesbare Daten nicht ungefragt', async () => {
    localStorage.setItem('raetsel-editor.booklet', '{kaputt');
    const page = await start();
    await page.click('Behalten');
    await page.click('Ins Heft legen');
    expect(localStorage.getItem('raetsel-editor.booklet')).toBe('{kaputt');
    expect(page.text('main > [role=alert]')[0]).toContain('unlesbar');

    TestBed.resetTestingModule();
    const again = await start();
    await again.click('Verwerfen');
    await again.click('Ins Heft legen');
    expect(JSON.parse(localStorage.getItem('raetsel-editor.booklet')!).data.entries).toHaveLength(
      1,
    );
    expect(again.all('main > [role=alert]')).toHaveLength(0);
  });

  it('läuft bei vollem Speicher mit einer Meldung weiter', async () => {
    const page = await start();
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError');
    });
    await page.click('Ins Heft legen');
    full.mockRestore();
    expect(page.text('main > [role=alert]')[0]).toContain('fehlgeschlagen');
    expect(page.button('Heft (1)')).toBeTruthy();
  });
});
