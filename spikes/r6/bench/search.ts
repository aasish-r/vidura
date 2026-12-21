import { DatabaseSync } from 'node:sqlite';
import { ASK, DOCS } from '../test/search-data.ts';
import { fold, match, near, rank, SQL, terms } from '../src/search.ts';
import { rng } from './rng.ts';
type Row = { id: string; text: string; fold: string; day: string; score: number };
const r = rng(7), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
const A = 'Lunch with the team|Call the bank|Paid the plumber|Slept late again|Aaj ka din theek tha|Kal office jaldi jana hai|Groceries mangwani hain|Meeting lambi chali|Read two chapters|Traffic was terrible|Ghar ki safai|Paid the gardener|Train late thi|Dinner bahar kiya|Walked to work|Watched the match|Bought new shoes|Bus nahi mili|Finished the slides|Phone charge karna hai'.split('|');
const B = 'and it was fine|400 rupees|before noon|with Divya|phir ghar aa gayi|by Monday|and felt better|bahut thak gayi|for the second time|sab theek hai|after the rain|on the way home|1200 lage|as usual|kal phir dekhte hain|with the kids|in the evening|jaldi so gayi'.split('|');
const n = +(process.argv[2] ?? 5000), docs: [string, string, string][] = [...DOCS, ...Array.from({ length: n }, (_, i): [string, string, string] => [`x${i}`, `2026-${String(1 + i % 12).padStart(2, '0')}-${String(1 + i % 28).padStart(2, '0')}`, `${pick(A)} ${pick(B)}. ${pick(A)}.`])];
const db = new DatabaseSync(':memory:'); db.exec(SQL.make); db.exec(`CREATE VIRTUAL TABLE plain USING fts5(text, id UNINDEXED, tokenize = "unicode61 remove_diacritics 2", prefix = '2 3')`);
db.exec('BEGIN'); const ins = db.prepare('INSERT INTO words VALUES (?,?,?,?,?)'), ip = db.prepare('INSERT INTO plain VALUES (?,?)'); for (const [id, day, t] of docs) { ins.run(t, fold(t), id, day, 'said'); ip.run(t, id); } db.exec('COMMIT');
const find = db.prepare(SQL.find), q1 = db.prepare('SELECT id FROM plain WHERE plain MATCH ? ORDER BY rank LIMIT 4'), q2 = db.prepare('SELECT id FROM words WHERE words MATCH ? ORDER BY bm25(words) LIMIT 4');
const ways: Record<string, (q: string) => string[]> = {
  'whole words, prefixes (unicode61)': (q) => q1.all(terms(q).map((w) => `"${w}"*`).join(' OR ')).map((x) => String(x.id)),
  'trigram, as written': (q) => { const t = terms(q).filter((w) => [...w].length > 2); return t.length ? q2.all(t.map((w) => `text : "${w}"`).join(' OR ')).map((x) => String(x.id)) : []; },
  'trigram, as written and folded, ranked': (q) => { const m = match(q); return m.fts ? rank(q, find.all(m.fts, '', '9') as unknown as Row[]).slice(0, 4).map((x) => x.id) : []; },
  '… and nearly, when that finds nothing good': (q) => { const m = match(q); let rows = m.fts ? find.all(m.fts, '', '9') as unknown as Row[] : []; const e = near(q); if (rows.length < 4 && e) rows = [...rows, ...(find.all(e, '', '9') as unknown as Row[]).filter((x) => !rows.some((y) => y.id === x.id))]; return rank(q, rows).slice(0, 4).map((x) => x.id); },
};
for (const [name, f] of Object.entries(ways)) {
  const t = performance.now(), hits = ASK.map(([q, want]) => { const got = f(q); return got.some((g) => want.includes(g)); }), ms = (performance.now() - t) / ASK.length;
  console.log(`${name.padEnd(46)} first 25: ${hits.slice(0, 25).filter(Boolean).length}   held-out 25: ${hits.slice(25).filter(Boolean).length}   ${ms.toFixed(2)} ms   missed: ${ASK.filter((_, i) => !hits[i]).map(([q]) => q).join(' / ')}`);
}
const size = (t: string) => Number((db.prepare(`SELECT sum(length(block)) AS n FROM ${t}_data`).get() as { n: number }).n); console.log(`${docs.length} texts, ${docs.reduce((n, d) => n + d[2].length, 0)} characters; index: trigram ${size('words')} bytes, plain ${size('plain')} bytes`);
