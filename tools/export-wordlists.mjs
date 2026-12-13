// Einmaliger Export: Postgres-Tabelle "woerter" -> public/data/wordlists.json
// Jede Spalte ausser "id" ist eine Wörterliste.
//
// Das Passwort steht absichtlich nicht hier, sondern kommt aus PGPASSWORD.
// Optional: PSQL (Pfad zu psql), PGHOST, PGPORT, PGUSER, PGDATABASE.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const env = process.env;
if (!env.PGPASSWORD) {
  console.error('PGPASSWORD ist nicht gesetzt.');
  process.exit(1);
}

const psql = env.PSQL ?? 'C:/Program Files/PostgreSQL/14/bin/psql.exe';
const raw = execFileSync(
  psql,
  [
    '-w', '-X', '-A', '-t',
    '-h', env.PGHOST ?? 'localhost',
    '-p', env.PGPORT ?? '5432',
    '-U', env.PGUSER ?? 'postgres',
    '-d', env.PGDATABASE ?? 'woertersuche',
    '-c', 'SELECT row_to_json(w) FROM woerter w ORDER BY id',
  ],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...env, PGCLIENTENCODING: 'UTF8' } },
);

const rows = raw.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
if (rows.length === 0) {
  console.error('Die Tabelle "woerter" ist leer, es wurde nichts geschrieben.');
  process.exit(1);
}

// Nur für Anzeigenamen: ae/oe/ue wird zum Umlaut, ausser nach einem Vokal ("Bauernhof").
// Das ist nur für die heutigen Spaltennamen geprüft. Die Wörter selbst bleiben unverändert.
const lowercaseWords = new Set(['und', 'für', 'des']);
const toName = (column) =>
  column
    .replace('suessigkeiten', 'süßigkeiten')
    .replace('grosse', 'große')
    .replaceAll('ae', 'ä')
    .replaceAll('oe', 'ö')
    .replace(/(?<![aeou])ue/g, 'ü')
    .split('_')
    .filter(Boolean)
    .map((p, i) => (i > 0 && lowercaseWords.has(p) ? p : p[0].toUpperCase() + p.slice(1)))
    .join(' ');

// Tippfehler in der Datenbank, die beim Export korrigiert werden.
const corrections = new Map([['Wuertzen', 'Wuerzen']]);

const lists = [];
for (const column of Object.keys(rows[0]).filter((c) => c !== 'id')) {
  const values = rows.map((r) => r[column]).filter((v) => v !== null).map((v) => String(v).trim()).map((v) => corrections.get(v) ?? v);
  const words = [...new Set(values.filter(Boolean))];
  if (words.length !== values.length) {
    console.warn(`${column}: ${values.length - words.length} leere oder doppelte Einträge entfernt`);
  }
  if (words.length === 0) {
    console.warn(`${column}: keine Wörter, Liste übersprungen`);
    continue;
  }
  lists.push({ id: column, name: toName(column), words });
}

const target = fileURLToPath(new URL('../public/data/wordlists.json', import.meta.url));
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify({ version: 1, lists }, null, 2) + '\n', 'utf8');
console.log(`${lists.length} Listen, ${lists.reduce((n, l) => n + l.words.length, 0)} Wörter -> ${target}`);
