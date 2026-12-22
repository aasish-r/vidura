// Statements handed to the engine. The papers are invented: they come from @vidura/money's own maker of papers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, balance, LARGEST, packChange, spending, type Rec, type Store, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { accountPdf, month, SECRETS, type Account, type Tx } from '@vidura/money/fixtures';
import { CHANGE_MAX } from '@vidura/sync';
import type { Done } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
const engine = (records: Store = meera(), more: Partial<Options> = {}): Host => createEngine({ records, sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, ...more });
const hand = (e: Host, bytes: Uint8Array): Promise<Done> => e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes }), pick = (e: Host, d: Done, option: string) => e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option });
const small = (txs: Tx[], more: Partial<Account> = {}): Account => ({ opening: 10_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs, ...more }), face = (e: Host) => JSON.stringify([...e.store.haps()].map((h) => [h.id, h.effects, h.state]).sort());
const stored = (e: Host) => e.ctx().sql!.all<{ id: string }>('SELECT id FROM file').map((x) => x.id);

test('her own statement agrees with every figure, and is one change that one undo takes back', async () => {
  const e = engine(), m = month(true), spent = () => spending(e.store, '2026-12-01', '2026-12-17').total, was = spent(), before = face(e), d = await hand(e, accountPdf(m.account));
  assert.ok(d.ok && d.change); assert.equal(d.line, `${m.account.txs.length} entries. Every one was here already.`); assert.equal(spent(), was); assert.equal(balance(e.store, e.store.find('account')!, '2026-12-17'), 4_820_000); assert.equal(stored(e).length, 1);
  const kept = e.store.find(stored(e)[0])!; assert.equal(kept.role, 'file'); assert.equal(kept.file?.type, 'application/pdf'); assert.equal((await hand(e, accountPdf(m.account))).line, 'I have this paper already.');
  await e.run({ do: 'undo', change: d.change! }); assert.equal(face(e), before); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.ok((await hand(e, accountPdf(m.account))).change, 'and it can be filed again');
});
test('what the paper changed is said, and so are days that no paper covers', async () => {
  const r = meera(); r.commit('meera', [{ id: 'dinner', act: 'do', by: 'meera', via: 'said', state: 'done', text: 'Swiggy', when: { day: '2026-12-16' }, effects: [{ thing: 'account', kind: 'moves', n: -60_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 60_000, unit: 'INR' }] }]);
  const e = engine(r), d = await hand(e, accountPdf(small([{ day: '2026-12-16', n: -64_000, words: 'UPI-SWIGGY-swiggy@okbank' }]))); assert.equal(d.line, '1 entry. It was here already. You said ₹600. The statement says ₹640, and I count ₹640.');
  const f = engine(); await hand(f, accountPdf(small([{ day: '2026-11-02', n: -100, words: 'X' }], { from: '2026-11-01', to: '2026-11-10' }))); const g = await hand(f, accountPdf(small([{ day: '2026-11-22', n: -100, words: 'X' }], { from: '2026-11-21', to: '2026-11-30' }))); assert.match(g.line!, /No paper covers Wed 11 to Fri 20, so a payment may be missing|No paper covers .*11.* to .*20.*, so a payment may be missing/);
});
test('a question comes first, nothing is written before the answer, and "not mine" keeps nothing', async () => {
  const e = engine(), before = whole(e.store), pdf = accountPdf({ ...month().account, holder: 'ARJUN SAMPLE', ends: '9999' }), d = await hand(e, pdf);
  assert.match(d.asks!.text, /made out to ARJUN SAMPLE\. Is the account ending 9999 yours\?/); assert.deepEqual(d.asks!.options, [{ key: 'mine', label: 'Yes, mine' }, { key: 'not mine', label: 'Not mine' }]); assert.equal(whole(e.store), before);
  const no = await pick(e, d, 'not mine'); assert.deepEqual([no.ok, no.change, no.line], [true, undefined, 'Then I have kept nothing from it.']); assert.equal(whole(e.store), before); assert.deepEqual(stored(e), []); assert.equal((await pick(e, d, 'mine')).ok, false, 'that paper is closed');
  let y = await pick(e, await hand(e, pdf), 'mine'); while (y.asks) y = await pick(e, y, 'new'); assert.ok(y.change); assert.ok([...e.store.things()].some((t) => t.ends?.includes('9999')));
});
test('which of two accounts, and a file that does not match its own checksum, are asked in the same way', async () => {
  const s = meera(); s.commit('meera', [{ ...(s.thing('account') as Thing), ends: undefined } as Rec]); const e = engine(s), d = await hand(e, accountPdf(small([{ day: '2026-12-03', n: -100, words: 'X' }]))); assert.equal(d.asks!.text, 'Which account is this, ending 1234?'); assert.equal(d.asks!.options[0].label, 'Salary account'); assert.ok((await pick(e, d, 'account')).change);
  const b = accountPdf(month(true).account); b[Buffer.from(b).lastIndexOf('\nendstream') - 1] ^= 1; const f = engine(), q = await hand(f, b); assert.match(q.asks!.text, /damaged/); assert.equal((await pick(f, q, 'leave')).change, undefined); assert.ok((await pick(f, await hand(f, b), 'file')).change);
});
test('two papers with a different balance for one day: she says which is right, and both stay as witnesses', async () => {
  const one = accountPdf(small([{ day: '2026-12-03', n: -100, words: 'X' }])), two = accountPdf(small([{ day: '2026-12-05', n: -5100, words: 'Y' }], { from: '2026-12-04' }));
  for (const [key, want] of [['earlier', 9_999_900], ['this', 9_994_900]] as const) {
    const e = engine(); assert.ok((await hand(e, one)).change); const before = whole(e.store), d = await hand(e, two); assert.match(d.asks!.text, /Two papers give Salary account a different balance for today\. Which one is right\?/); assert.equal(whole(e.store), before);
    assert.deepEqual(d.asks!.options.map((o) => o.label), ['₹99,949, on this paper', '₹99,999, on the earlier one']); assert.ok((await pick(e, d, key)).change); const r = e.store.get('read:account:2026-12-17') as { effects: { n: number }[]; from: unknown[] }; assert.equal(r.effects[0].n, want); assert.equal(r.from.length, 2); assert.equal(balance(e.store, e.store.find('account')!, '2026-12-17'), want);
  }
});
test('a locked paper opens with sealed facts, and the shape that worked is remembered but never the password', async () => {
  const pdf = accountPdf(month(true).account, 'lined', { lock: { with: 'aes-128', password: 'MEER0703' } }), shut = engine(), d = await hand(shut, pdf); assert.match(d.line!, /This file is locked, so I have only kept it\..*Date of birth/); assert.equal(stored(shut).length, 1); assert.ok(d.change);
  const e = engine(meera(), { papers: { thread: () => 'here', secrets: async () => SECRETS } }); assert.ok((await hand(e, pdf)).change); const kept = JSON.stringify([whole(e.store), e.ctx().sql!.all('SELECT * FROM kept')]); assert.match(kept, /N4 DD MM/); for (const x of ['MEER0703', '1991-03-07']) assert.ok(!kept.includes(x), x);
});
test('a file that is not a statement is kept as it is', async () => {
  const e = engine(); for (const [bytes, line] of [[new Uint8Array([1, 2, 3]), undefined], [new TextEncoder().encode('%PDF-1.7 and then nothing'), 'I have kept the file, but I could not read it.']] as const) { const d = await hand(e, bytes); assert.ok(d.change); assert.equal(d.line, line); } assert.equal(stored(e).length, 2);
});
test('a statement shared from another app is read at once; one that needs an answer waits as a file until she opens it', async () => {
  const e = engine(), give = async (id: string, b: Uint8Array) => { await e.take([{ id, v: 1, source: 'share', kind: 'file', at: NOW, zone: 'Asia/Kolkata', body: { name: 'december.pdf', type: 'application/pdf', size: b.length } } as never], async () => b as never); await e.idle(); };
  await give('s1', accountPdf(month(true).account)); assert.equal(e.store.get('in:s1'), undefined); assert.ok(e.store.things('file').some((t) => t.id.startsWith('file:')));
  await give('s2', accountPdf({ ...month().account, holder: 'ARJUN SAMPLE', ends: '9999' })); assert.equal(e.store.find('in:s2')?.role, 'file'); const d = await e.run({ do: 'read', id: 'in:s2' }); assert.ok(d.asks); let y = await pick(e, d, 'mine'); while (y.asks) y = await pick(e, y, 'new'); assert.ok(y.change); assert.equal(e.store.get('in:s2'), undefined);
});
test('everything forgotten while a paper is being read: nothing of it comes back', async () => {
  const e = createEngine({ clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } }), reading = hand(e, accountPdf(month().account)); await e.run({ do: 'forgetEverything', sure: true }); await reading; assert.equal(e.store.recs.size, 0);
});
test('a year of payments is one change that can be sent; more than a change can hold is refused whole, and said', async () => {
  const lines = (n: number): Tx[] => Array.from({ length: n }, (_, i) => ({ day: addDays('2026-01-01', Math.floor((i * 340) / n)), n: -(1000 + i * 7), words: `UPI-SHOP NUMBER ${i}-pay@okbank`, ref: String(600_000_000_000 + i) })), paper = (n: number) => accountPdf(small(lines(n), { opening: 1e9, from: '2026-01-01', to: '2026-12-10' }));
  const e = engine(), d = await hand(e, paper(2000)); assert.ok(d.change, d.line); const bytes = packChange(e.store.log.get(d.change!)!).length; assert.ok(bytes < CHANGE_MAX * 0.95, `${bytes}`); assert.equal(LARGEST, CHANGE_MAX);
  const f = engine(), before = whole(f.store), no = await hand(f, paper(4000)); assert.equal(no.ok, false); assert.match(no.line!, /more than I can take in at once/); assert.equal(whole(f.store), before);
});
test('the entries and the account say which days no statement covers, and an account without a paper says nothing about any day', async () => {
  const e = engine(), page = async (month?: string, line?: string) => (await e.once('entries', { ...(line ? { line } : {}), ...(month ? { month } : {}) })).uncovered; assert.equal(await page(), undefined);
  await hand(e, accountPdf(small([{ day: '2026-11-05', n: -100, words: 'X' }], { from: '2026-11-04', to: '2026-11-10' }))); assert.equal(await page('2026-11'), 'No statement of Salary account covers Sun 1 Nov to Tue 3 Nov and Wed 11 Nov to Mon 30 Nov, so a payment may be missing.');
  const d = await hand(e, accountPdf(small([{ day: '2026-11-22', n: -100, words: 'X' }], { from: '2026-11-21', to: '2026-12-10' }))), nov = await page('2026-11'), days = 'Wed 11 Nov to Fri 20 Nov';
  assert.ok(d.line!.includes(days)); assert.equal(nov, `No statement of Salary account covers Sun 1 Nov to Tue 3 Nov and ${days}, so a payment may be missing.`, 'the paper and the page name the same days');
  const dec = await page(); assert.equal(dec, 'No statement of Salary account covers Fri 11 to today, so a payment may be missing.'); assert.equal(await page(undefined, 'account'), dec); assert.equal((await e.once('line', { id: 'account' })).note, dec); assert.equal(await page(undefined, 'fund'), undefined); assert.equal((await e.once('line', { id: 'fund' })).note, undefined);
  const f = engine(); await hand(f, accountPdf(month(true).account)); assert.equal((await f.once('entries', {})).uncovered, undefined, 'a statement for the whole of it leaves nothing to say');
});
