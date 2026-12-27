// Statements handed to the engine. The papers are invented: they come from @vidura/money's own maker of papers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, balance, LARGEST, packChange, spending, type Rec, type Store, type Thing } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import { accountPdf, appPdf, month, SECRETS, type Account, type Tx } from '@vidura/money/fixtures';
import { CHANGE_MAX } from '@vidura/sync';
import type { Done } from '../src/api.ts';
import { createEngine, type Host, type Options } from '../src/host.ts';
import { TooLong } from '../src/saved.ts';
import { nodeSql, onDisk, whole } from './node-sql.ts';
import { forgetAll } from './twice.ts';
import { own } from '../../../tools/safe/own-time.ts';

const NOW = Date.UTC(2026, 11, 17, 11, 12);
const engine = (records: Store = meera(), more: Partial<Options> = {}): Host => createEngine({ rules: true, records, sql: nodeSql(), me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' }, ...more });
const hand = (e: Host, bytes: Uint8Array): Promise<Done> => e.run({ do: 'file', name: 'december.pdf', type: 'application/pdf', bytes }), pick = (e: Host, d: Done, option: string) => e.run({ do: 'paper', paper: d.asks!.paper, key: d.asks!.key, option });
const small = (txs: Tx[], more: Partial<Account> = {}): Account => ({ opening: 10_000_000, ends: '1234', from: '2026-12-01', to: '2026-12-17', txs, ...more }), face = (e: Host) => JSON.stringify([...e.store.haps()].map((h) => [h.id, h.effects, h.state]).sort());
const stored = (e: Host) => e.ctx().sql!.all<{ id: string }>('SELECT id FROM file').map((x) => x.id);

test('her own statement agrees with every figure, and is one change that one undo takes back', async () => {
  const e = engine(), m = month(true), spent = () => spending(e.store, '2026-12-01', '2026-12-17').total, was = spent(), before = face(e), d = await hand(e, accountPdf(m.account));
  assert.ok(d.ok && d.change); assert.equal(d.line, `${m.account.txs.length} entries. Every one was here already.`); assert.equal(spent(), was); assert.equal(balance(e.store, e.store.find('account')!, '2026-12-17'), 4_820_000); assert.equal(stored(e).length, 1);
  const kept = e.store.find(stored(e)[0])!; assert.equal(kept.role, 'file'); assert.equal(kept.file?.type, 'application/pdf'); assert.equal((await hand(e, accountPdf(m.account))).line, 'I have this paper already.');
  await e.run({ do: 'undo', change: d.change! }); assert.equal(face(e), before); assert.equal(onDisk(e.ctx().sql!), whole(e.store)); assert.ok((await hand(e, accountPdf(m.account))).change, 'and it can be filed again');
});
test('when the rules for reading it do not come, the file is kept and that is said, no sum is filed, and the next try reads it', async () => {
  let there = false; const e = engine(meera(), { papers: { thread: () => 'here', rules: () => (there ? import('../src/paper-rules.ts') : Promise.reject(new Error('no connection'))) } }), pdf = accountPdf(small([{ day: '2026-12-03', n: -100, words: 'X' }])), before = face(e);
  const d = await hand(e, pdf); assert.deepEqual([d.ok, d.line, d.asks], [true, 'I have kept the file, but I could not read it.', undefined]); assert.equal(face(e), before); assert.equal(stored(e).length, 1);
  there = true; const again = await e.run({ do: 'read', id: stored(e)[0] }); assert.equal(again.line, '1 entry. It is new.'); assert.notEqual(face(e), before);
});
test('what the paper changed is said, and so are days that no paper covers', async () => {
  const r = meera(); r.commit('meera', [{ id: 'dinner', act: 'do', by: 'meera', via: 'said', state: 'done', text: 'Swiggy', when: { day: '2026-12-16' }, effects: [{ thing: 'account', kind: 'moves', n: -60_000, unit: 'INR' }, { thing: 'food', kind: 'moves', n: 60_000, unit: 'INR' }] }]);
  const e = engine(r), d = await hand(e, accountPdf(small([{ day: '2026-12-16', n: -64_000, words: 'UPI-SWIGGY-swiggy@okbank' }]))); assert.equal(d.line, '1 entry. It was here already. You said ₹600. The statement says ₹640, and I count ₹640.');
  const f = engine(); await hand(f, accountPdf(small([{ day: '2026-11-02', n: -100, words: 'X' }], { from: '2026-11-01', to: '2026-11-10' }))); const g = await hand(f, accountPdf(small([{ day: '2026-11-22', n: -100, words: 'X' }], { from: '2026-11-21', to: '2026-11-30' }))); assert.match(g.line!, /No paper covers Wed 11 to Fri 20, so a payment may be missing|No paper covers .*11.* to .*20.*, so a payment may be missing/);
});
test('a line of a paper that could not be proved is said, with how many there are', async () => {
  const pays = (ref: string) => ({ day: '2026-12-16' as const, n: -12_000, words: '', who: 'Rapido', ref }), e = engine(), of = async (more: { totals?: false }, ...refs: string[]) => (await hand(e, appPdf({ from: '2026-12-01', to: '2026-12-17', ends: '4321', txs: refs.map(pays), ...more }))).line!;
  e.change(() => e.store.commit('meera', [{ ...(e.store.thing('account') as Thing), ends: ['4321'] }]));
  assert.doesNotMatch(await of({}, '600000000111'), /could not prove/); assert.match(await of({ totals: false }, '600000000111', '600000000112'), /One line I could not prove, so I left it out\./);
  assert.match(await of({ totals: false }, '600000000111', '600000000112', '600000000113'), /Two lines I could not prove, so I left them out\./);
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
  const e = engine(); for (const [bytes, line] of [[new Uint8Array([1, 2, 3]), 'I have kept december.pdf. I could not read what is in it. What I can read is a statement of a bank, a card or a payment app, as a PDF with text in it.'], [new TextEncoder().encode('%PDF-1.7 and then nothing'), 'I have kept the file, but I could not read it.']] as const) { const d = await hand(e, bytes); assert.ok(d.change); assert.equal(d.line, line); } assert.equal(stored(e).length, 2);
});
test('a statement shared from another app is read at once; one that needs an answer waits as a file until she opens it', async () => {
  const e = engine(), give = async (id: string, b: Uint8Array) => { await e.take([{ id, v: 1, source: 'share', kind: 'file', at: NOW, zone: 'Asia/Kolkata', body: { name: 'december.pdf', type: 'application/pdf', size: b.length } } as never], async () => b as never); await e.idle(); };
  await give('s1', accountPdf(month(true).account)); assert.equal(e.store.get('in:s1'), undefined); assert.ok(e.store.things('file').some((t) => t.id.startsWith('file:')));
  await give('s2', accountPdf({ ...month().account, holder: 'ARJUN SAMPLE', ends: '9999' })); assert.equal(e.store.find('in:s2')?.role, 'file'); const d = await e.run({ do: 'read', id: 'in:s2' }); assert.ok(d.asks); let y = await pick(e, d, 'mine'); while (y.asks) y = await pick(e, y, 'new'); assert.ok(y.change); assert.equal(e.store.get('in:s2'), undefined);
});
test('everything forgotten while a paper is being read: nothing of it comes back', async () => {
  const e = createEngine({ rules: true, clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } }), reading = hand(e, accountPdf(month().account)); await forgetAll(e); await reading; assert.equal(e.store.recs.size, 0);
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

const pdf = accountPdf(month().account), MINE = { ...month().account, holder: 'ARJUN SAMPLE', ends: '9999' }, whose = accountPdf(MINE);
let seen = 0; const share = async (e: Host, bytes: Uint8Array) => { const id = `s${++seen}`; assert.deepEqual(await e.take([{ id, at: NOW, source: 'share', kind: 'file', body: { name: 'november.pdf', type: 'application/pdf', size: bytes.length } }], async () => bytes as Uint8Array<ArrayBuffer>), [id]); await e.idle(); return `in:${id}`; };
const card = async (e: Host) => (await e.once('bell', {})).questions.filter((q) => q.asks), rung = (e: Host) => { let n = -1; e.status((s) => { n = s.bell; }); return Promise.resolve().then(() => n); };
/** The same records opened again, as after the phone was switched off. */
const again = async (sql: ReturnType<typeof nodeSql>): Promise<Host> => { const e = createEngine({ rules: true, sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } }); await Promise.resolve(); await e.idle(); return e; };

test('shared, asked, restarted, answered, filed, undone: the question waits in the bell and counts, and the undone paper asks again', async () => {
  const sql = nodeSql(), first = engine(meera(), { sql }), was = await rung(first), before = face(first), id = await share(first, whose), [q] = await card(first);
  assert.equal(q.title, 'Your statement for December is here.'); assert.match(q.asks!.text, /Is the account ending 9999 yours\?/); assert.deepEqual(q.futures, []); assert.equal(await rung(first), was + 1); assert.equal(face(first), before, 'nothing is filed before the answer');
  const e = await again(sql); assert.deepEqual(await card(e), [q], 'the same question after a restart'); assert.equal(await rung(e), was + 1);
  let d = await pick(e, { ok: true, asks: q.asks! }, 'mine'); while (d.asks) { assert.deepEqual((await card(e)).map((x) => x.asks), [d.asks], 'the next question takes its place'); d = await pick(e, d, 'new'); }
  assert.ok(d.change); assert.notEqual(face(e), before); assert.deepEqual(await card(e), []); assert.equal(await rung(e), was); assert.equal(e.store.find(id), undefined, 'the paper took the place of the file'); assert.deepEqual(await card(await again(sql)), [], 'and it stays answered');
  await e.run({ do: 'undo', change: d.change! }); await e.idle(); assert.equal(face(e), before); assert.ok(e.store.find(id)); assert.deepEqual(await card(e), [q]);
});
test('shared twice is asked once, and "not mine" puts both files away for good, until that is undone', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }), before = face(e), ids = [await share(e, whose), await share(e, whose)], all = await card(e); assert.equal(all.length, 1); assert.equal((await card(await again(sql))).length, 1);
  const d = await pick(e, { ok: true, asks: all[0].asks! }, 'not mine'); assert.deepEqual([d.line, face(e)], ['Then I have kept nothing from it.', before]); assert.ok(d.change); assert.deepEqual(ids.map((x) => e.store.find(x)), [undefined, undefined]); assert.deepEqual(await card(e), []); assert.deepEqual(await card(await again(sql)), []);
  await e.run({ do: 'undo', change: d.change! }); await e.idle(); assert.equal((await card(e)).length, 1);
});
test('a question that settles itself is still hers to answer, a paper that asks nothing is filed at once, and once undone it is left alone', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql }); await share(e, whose); const own = await hand(e, whose); let d = await pick(e, own, 'mine'); while (d.asks) d = await pick(e, d, 'new'); assert.ok(d.change); assert.deepEqual(await card(e), [], 'the very same paper, filed from the page');
  const part = (from: string, to: string) => accountPdf({ ...MINE, from, to, opening: MINE.txs.reduce((n, t) => (t.day < from ? n + t.n : n), MINE.opening), txs: MINE.txs.filter((t) => t.day >= from && t.day <= to) }), disk = nodeSql(), f = engine(meera(), { sql: disk }); await share(f, part('2026-11-18', '2026-11-30'));
  let x = await pick(f, await hand(f, part('2026-12-01', '2026-12-17')), 'mine'); while (x.asks) x = await pick(f, x, 'new'); assert.ok(x.change);
  for (const life of [f, await again(disk)]) { const [q] = await card(life); assert.equal(q?.title, 'Your statement for November is here.'); assert.equal(q.asks!.text, 'Shall I file it?', 'not filed in silence, also not at the next start'); }
  for (const [key, line] of [['leave', /kept nothing/], ['file', /^\d+ entr/]] as const) {
    const h = await again(disk), [q] = await card(h), d = await pick(h, { ok: true, asks: q.asks! }, key); assert.match(d.line!, line); assert.deepEqual(await card(h), []); if (key === 'leave') { await h.run({ do: 'undo', change: d.change! }); await h.idle(); }
  }
  const g = engine(meera(), { sql: nodeSql() }), was = face(g), id = await share(g, pdf); assert.notEqual(face(g), was); assert.deepEqual(await card(g), []); const undo = [...g.store.log.keys()].at(-1)!; await g.run({ do: 'undo', change: undo }); await g.idle(); assert.equal(face(g), was); assert.ok(g.store.find(id));
});
test('stopped between keeping a shared paper and reading it, it is read at the next start', async () => {
  const sql = nodeSql(), e = engine(meera(), { sql, papers: { thread: () => { throw new Error('stopped'); } } }); await share(e, whose); assert.deepEqual(await card(e), []); assert.equal((await card(await again(sql))).length, 1);
});
test('a row that nobody can read is shown as it is printed, the file is kept, and nothing on it is filed', async () => {
  const e = engine(), pdf = accountPdf(small([{ day: '2026-12-03', n: -100, words: 'X' }, { day: '2026-12-05', n: -512_300, words: 'CORNER SHOP' }]), 'lined', { plain: true }), text = Buffer.from(pdf).toString('latin1'); assert.ok(text.includes('5,123.00'), 'the figure stands plainly in this paper');
  const before = face(e), d = await hand(e, new Uint8Array(Buffer.from(text.replaceAll('5,123.00', '5,123:00'), 'latin1'))); assert.ok(d.ok); let last = d; while (last.asks) last = await pick(e, last, 'file');
  assert.match(last.line!, /^I have kept the file, but I could not read it\. This line on it I could not read: ".*CORNER SHOP.*5,123:00.*"\.$/); assert.equal(face(e), before); assert.equal(stored(e).length, 1);
});
const give = (e: Host, id: string, b: Uint8Array) => e.take([{ id, v: 1, source: 'share', kind: 'file', at: NOW, zone: 'Asia/Kolkata', body: { name: `${id}.pdf`, type: 'application/pdf', size: b.length } } as never], async () => b as never), opens = (e: Host) => e.once('bell', {}).then((b) => b.questions.filter((q) => q.asks));
test('a paper whose reading ended the app is never read by itself again: it is kept, the bell says so, and it can be opened by hand', async () => {
  const sql = nodeSql(), good = accountPdf(month(true).account); let calls = 0; const dies = { thread: () => { calls++; return { port: { addEventListener() {}, removeEventListener() {}, postMessage() {} } as unknown as Worker, stop() {} }; } };
  // The first app never hears back about it, and is gone in the middle. What it had written is all that the next one knows.
  const one = engine(meera(), { sql, papers: dies }); await give(one, 'bad', good); await give(one, 'next', accountPdf({ ...month(true).account, ends: '9999', holder: 'ARJUN SAMPLE' })); for (let i = 0; i < 40 && !calls; i++) await new Promise((r) => { setTimeout(r, 5); }); assert.equal(calls, 1, 'one at a time'); one.stop();
  let again = 0; const two = createEngine({ rules: true, sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => { again++; return 'here'; } } }); await two.idle(); await new Promise((r) => { setTimeout(r, 20); }); await two.idle();
  assert.equal(again, 1, 'only the other one is read'); assert.equal(two.store.find('in:bad')?.role, 'file'); const bell = await opens(two), bad = bell.find((q) => q.id === 'unread:in:bad')!; assert.equal(bad.title, 'bad.pdf'); assert.equal(bad.asks!.text, 'I could not read this paper. It is kept as a file.'); assert.equal(bell.length, 2);
  assert.ok((await two.run({ do: 'read', id: 'in:bad' })).change, 'by hand it is read'); assert.ok(!(await opens(two)).some((q) => q.id === 'unread:in:bad'));
});
test('the bell lets go of a paper that could not be read, and the file stays', async () => {
  const sql = nodeSql(), one = engine(meera(), { sql, papers: { thread: () => ({ port: { addEventListener() {}, removeEventListener() {}, postMessage() {} } as unknown as Worker, stop() {} }) } }); await give(one, 'bad', accountPdf(month(true).account)); await new Promise((r) => { setTimeout(r, 50); }); one.stop();
  const two = createEngine({ rules: true, sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => 'here' } }); await two.idle(); const [q] = await opens(two);
  assert.ok((await two.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'leave' })).ok); assert.deepEqual(await opens(two), []); assert.equal(two.store.find('in:bad')?.role, 'file'); assert.equal(stored(two).length, 1);
});
test('a paper that was read and can never be filed is tried once, and not at every start', async () => {
  const sql = nodeSql(), pdf = accountPdf(month(true).account), e = engine(meera(), { sql });
  const refuse = e.store.rule; e.store.rule = (r, get) => ('role' in r && r.role === 'file' && r.id.startsWith('file:') ? ['never'] : refuse?.(r, get) ?? []); await give(e, 'long', pdf); await e.idle(); await e.idle(); e.stop();
  let calls = 0; const two = createEngine({ rules: true, sql, me: 'meera', clock: () => NOW, random: (k) => crypto.getRandomValues(new Uint8Array(k)), zone: 'Asia/Kolkata', locale: 'en-IN', papers: { thread: () => { calls++; return 'here'; } } }); await Promise.resolve(); await two.idle(); assert.equal(calls, 0); assert.deepEqual((await opens(two)).map((q) => q.id), ['unread:in:long']);
});
const LONG = 'AT THE CORNER OF THE LONG STREET NEAR THE OLD TOWN';
// Issue 9, the second way: a question that is open is asked for by the bell and its count at every change and every minute.
const many = (n: number, more: Partial<Account> = {}, words = ''): Account => small(Array.from({ length: n }, (_, i) => ({ day: `2026-12-${String(1 + Math.floor((i * 16) / n)).padStart(2, '0')}`, n: -100 - i, words: `SHOP ${i} ${words}` })), more), clashing = accountPdf(small([{ day: '2026-12-03', n: -100, words: 'X' }]));
test('with any paper waiting, a tick stays under a tenth of a second, whatever the paper: also when something was just written down', async () => {
  const torn = accountPdf(many(2000)); torn[Buffer.from(torn).lastIndexOf('\nendstream') - 1] ^= 1; const nameless = () => { const s = meera(); s.commit('meera', [{ ...(s.thing('account') as Thing), ends: undefined } as Rec, ...Array.from({ length: 8 }, (_, i) => ({ id: `other${i}`, role: 'line' as const, name: `Other ${i}`, by: 'meera', via: 'said' as const, line: { unit: 'INR', shape: 'level' as const, kind: 'account' as const } }))]); return s; };
  for (const [name, papers, records] of [['another balance', [clashing, accountPdf(many(2000))], meera()], ['which account', [accountPdf(many(2000))], nameless()], ['whose', [accountPdf(many(2000, { holder: 'ARJUN SAMPLE', ends: '9999' }))], meera()], ['damaged', [torn], meera()]] as const) {
    let now = NOW; const e = engine(records, { clock: () => now }); for (const [i, b] of papers.entries()) { await give(e, `p${i}`, b); await e.idle(); } assert.equal((await opens(e)).length, 1, name);
    const drawn: unknown[] = [], stop = e.status((x) => { drawn.push(x); }), took: number[] = []; for (let i = 0; i < 6; i++) { now += 60_000; const t = own(); if (i % 2) await e.run({ do: 'write', text: `Line ${i}` }); await opens(e); await e.once('bell', {}); took.push(own() - t); } stop();
    assert.ok(Math.min(took[1], took[3], took[5]) < 100 && Math.min(took[0], took[2], took[4]) < 100, `${name}: ${took.map(Math.round).join(', ')} ms`); assert.equal((await opens(e)).length, 1, name);
  }
});
test('a paper that is more than one change can hold asks nothing: it is said at once, and never brought back', async () => {
  const long = accountPdf(many(3000, {}, LONG)), whose = accountPdf(many(3000, { holder: 'ARJUN SAMPLE', ends: '9999' }, LONG));
  for (const b of [long, whose]) {
    const sql = nodeSql(), e = engine(meera(), { sql }); await give(e, 'one', clashing); await e.idle(); await give(e, 'two', b); await e.idle(); const before = whole(e.store); assert.deepEqual((await opens(e)).map((q) => q.asks!.text), ['I could not read this paper. It is kept as a file.']);
    const d = await e.run({ do: 'read', id: 'in:two' }); assert.deepEqual([d.ok, d.asks], [false, undefined]); assert.match(d.line!, /more than I can take in at once/); assert.equal(whole(e.store), before); assert.deepEqual((await opens(e)).map((q) => q.id), ['unread:in:two']); e.stop();
  }
});
test('an answer that cannot be filed ends the question; one that only the disk refused keeps it', async () => {
  const two = accountPdf(small([{ day: '2026-12-05', n: -5100, words: 'Y' }], { from: '2026-12-04' }));
  for (const [why, left] of [['long', 'unread:in:two'], ['disk', undefined]] as const) {
    const sql = nodeSql(), e = engine(meera(), { sql }); await give(e, 'one', clashing); await e.idle(); await give(e, 'two', two); await e.idle(); const [q] = await opens(e);
    // It grew meanwhile, or the disk is full: whatever is written now is turned away once.
    const was = sql.transaction.bind(sql); let once = true; sql.transaction = (a) => { if (once) { once = false; throw why === 'long' ? new TooLong() : new Error('disk full'); } was(a); };
    const d = await e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'this' }); assert.equal(d.ok, false, why); await e.idle(); assert.deepEqual((await opens(e)).map((x) => x.id), [left ?? q.id], why);
    if (!left) assert.ok((await e.run({ do: 'paper', paper: q.asks!.paper, key: q.asks!.key, option: 'this' })).change); e.stop();
  }
});
test('an open question is worked out once, and again only when the records or its answers changed', async () => {
  let now = NOW; const e = engine(meera(), { clock: () => now }); await give(e, 'one', clashing); await e.idle(); await give(e, 'two', accountPdf(small([{ day: '2026-12-05', n: -5100, words: 'Y' }], { from: '2026-12-04' }))); await e.idle(); await opens(e);
  // Only the working out asks which balance stood there before.
  const seen = { n: 0 }, get = e.store.get.bind(e.store); e.store.get = ((id: string) => { if (id.startsWith('read:account:')) seen.n++; return get(id); }) as typeof get;
  await opens(e); now += 60_000; await opens(e); assert.equal(seen.n, 0, 'nothing changed'); await e.run({ do: 'write', text: 'A line' }); await opens(e); assert.ok(seen.n > 0, 'the records changed');
});
test('the account says which days no statement covers, and an account without a paper says nothing about any day', async () => {
  const e = engine(), note = async (id = 'account') => (await e.once('line', { id })).note; assert.equal(await note(), undefined);
  await hand(e, accountPdf(small([{ day: '2026-11-05', n: -100, words: 'X' }], { from: '2026-11-04', to: '2026-11-10' }))); const d = await hand(e, accountPdf(small([{ day: '2026-11-22', n: -100, words: 'X' }], { from: '2026-11-21', to: '2026-12-10' })));
  assert.ok(d.line!.includes('Wed 11 Nov to Fri 20 Nov')); assert.equal(await note(), 'No statement of Salary account covers Fri 11 to today, so a payment may be missing.'); assert.equal(await note('fund'), undefined);
  // Two papers of one month with days between them.
  const f = engine(); await hand(f, accountPdf(small([{ day: '2026-12-02', n: -100, words: 'X' }], { from: '2026-12-01', to: '2026-12-05' }))); await hand(f, accountPdf(small([{ day: '2026-12-10', n: -100, words: 'X' }], { from: '2026-12-09', to: '2026-12-17' })));
  assert.match((await f.once('line', { id: 'account' })).note!, /covers Sun 6 to Tue 8, so/);
});
