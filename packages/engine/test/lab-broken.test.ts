// The one short check before reports of labs are switched on (the LEAD, 27 December): a few broken files, handed to the whole app. Nothing hangs, the file is kept as it came, the other records stay, and a value that is shown is one that the whole paper has.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fc from 'fast-check';
import { BIG, labReport, quietPdf } from '@vidura/money/fixtures';
import { own } from '../../../tools/safe/own-time.ts';
import { createEngine } from './ai.ts';
import { nodeSql } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 23, 5, 12), FILE = Buffer.from(BIG.pdf), bytes = (s: string): Uint8Array => new Uint8Array(Buffer.from(s, 'latin1')), cut = (part: number): Uint8Array => new Uint8Array(FILE.subarray(0, Math.floor(FILE.length * part)));
async function handed(b: Uint8Array, name = 'report.pdf', labs = true) {
  const e = createEngine({ sql: nodeSql(), clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, ...(labs ? { labs } : {}) });
  await e.run({ do: 'address', as: 'Meera' }); await e.say('Call Kiran on Friday at 5 pm'); const before = [...e.store.recs.values()].filter((r) => !('role' in r) || r.role !== 'file').map((r) => JSON.stringify(r)), from = own(), d = await e.run({ do: 'file', name, type: 'application/pdf', bytes: b }), ms = own() - from;
  return { e, d, ms, before, values: () => [...e.store.haps()].filter((h) => h.lab) };
}
/** What every value of the whole paper looks like when it is shown. */
const right = async (b: Uint8Array): Promise<Map<string, string>> => { const x = await handed(b), all = new Map((x.d.asks?.rows ?? []).map((r) => [r.key, `${r.value} | ${r.note}`])); x.e.stop(); return all; };
async function holds(b: Uint8Array, truth: Map<string, string>, what: string): Promise<number> {
  const x = await handed(b), rows = x.d.asks?.rows ?? []; assert.ok(x.ms < 6000, `${what}: ${Math.round(x.ms)} ms`); assert.deepEqual(x.values(), [], `${what}: nothing counts before a yes`);
  for (const r of rows) assert.equal(`${r.value} | ${r.note}`, truth.get(r.key), `${what}: ${r.name}`);
  const now = new Set([...x.e.store.recs.values()].map((r) => JSON.stringify(r))); for (const r of x.before) assert.ok(now.has(r), `${what}: another record changed, ${r}`);
  const file = [...x.e.store.things('file')][0]; if (b.length) { assert.ok(file, `${what}: the file is kept`); assert.ok(x.d.line || x.d.asks, `${what}: it says what became of it`); assert.deepEqual((await x.e.run({ do: 'open', id: file.id })).file!.bytes, b, `${what}: as it came`); }
  if (x.d.asks?.options?.some((o) => o.key === 'keep')) { await x.e.run({ do: 'paper', paper: x.d.asks.paper, key: x.d.asks.key, option: 'keep' }); assert.equal(x.values().length, rows.length, what); }
  assert.ok((await x.e.say('What do I have on Friday?')).line, `${what}: it goes on answering`); x.e.stop(); return rows.length;
}
test('a few broken reports: cut short, empty, noise, another kind of file, pages that are missing or point at themselves', async () => {
  const truth = await right(BIG.pdf), text = FILE.toString('latin1'); assert.equal(truth.size, 24);
  const files: [string, Uint8Array][] = [['whole', BIG.pdf], ['empty', new Uint8Array()], ['one byte', bytes('%')], ['only the first line', bytes('%PDF-1.7\n')], ['a quarter', cut(0.25)], ['half', cut(0.5)], ['nine tenths', cut(0.9)], ['without its last twenty bytes', new Uint8Array(FILE.subarray(0, -20))], ['twice in one', new Uint8Array(Buffer.concat([FILE, FILE]))],
    ['noise in front', new Uint8Array(Buffer.concat([Buffer.alloc(900, 7), FILE]))], ['a page of the web', bytes('<html><script>alert(1)</script>Haemoglobin 11.2 g/dL</html>')], ['a picture that is called a report', bytes('\x89PNG\r\n\x1a\n0000')],
    ['pages that count wrong', bytes(text.replace(/\/Count \d+/, '/Count 99999'))], ['pages that hold themselves', bytes(text.replace(/\/Kids ?\[[^\]]*\]/, '/Kids [2 0 R 2 0 R]'))], ['no pages', bytes(text.replace(/\/Kids ?\[[^\]]*\]/, '/Kids []'))], ['lengths that are not so', bytes(text.replace(/\/Length \d+/g, '/Length 7'))]];
  for (const [what, b] of files) { const n = await holds(b, truth, what); if (what === 'whole') assert.equal(n, 24); }
});
test('dice: bytes changed anywhere in a report never change a value that is shown', async () => {
  quietPdf(); const truth = await right(BIG.pdf); let read = 0;
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.nat(FILE.length - 1), fc.nat(255)), { minLength: 1, maxLength: 6 }), async (xs) => { const b = new Uint8Array(FILE); for (const [i, v] of xs) b[i] = v; read += await holds(b, truth, JSON.stringify(xs)) ? 1 : 0; }), { numRuns: 60 });
  assert.ok(read > 0, 'some of them are still read, or this proves nothing');
});
test('a tree of pages that breaks off: the file is kept, what is shown is right, and what pdf.js drops on the way ends nothing', async () => {
  // Found by the dice (E8). Two bytes each, and pdf.js has asked for the second page before it sees that the first is none.
  const dropped = quietPdf(), truth = await right(BIG.pdf); for (const xs of [[[1959, 91], [2913, 57]], [[2912, 50], [1921, 255]], [[3026, 41], [107, 62]], [[2966, 37], [1917, 139]]]) { const b = new Uint8Array(FILE); for (const [i, v] of xs) b[i] = v; await holds(b, truth, JSON.stringify(xs)); }
  assert.ok(dropped() >= 4, `${dropped()} of them`);
});
test('a list of widths that does not fit its font: the file is kept, and no range is shown that the paper does not have', async () => {
  // Found by the dice: one byte, and "13.0 - 17.0" was "13.0 - 1 7.0", so nothing said that 11.2 lies outside it. "< 100" was "< 10".
  const truth = await right(BIG.pdf); for (const [i, v] of [[224, 48], [276, 49], [282, 58], [286, 47], [287, 11], [287, 160], [288, 45], [288, 48], [289, 65]]) { const b = new Uint8Array(FILE); assert.match(FILE.toString('latin1').slice(i - 170, i + 10), /Widths/); b[i] = v; assert.equal(await holds(b, truth, `${i} ${v}`), 0); }
});
test('switched off, a broken report is a file like any other', async () => {
  for (const b of [BIG.pdf, cut(0.5), labReport('19/12/2026', [['Haemoglobin', '11.2', 'g/dL', '13.0 - 17.0']])]) { const x = await handed(b, 'report.pdf', false); assert.equal(x.d.asks?.rows?.some((r) => r.key.startsWith('fix:')) ?? false, false); assert.deepEqual(x.values(), []); assert.ok(![...x.e.store.recs.values()].some((r) => r.format === 2)); x.e.stop(); }
});
