// The sums prove amounts. Here the days are made to prove themselves.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/pdf-thread.ts';
import { Store } from '@vidura/core';
import { meera, T } from '@vidura/core/demo';
import { daysHold, ordersOf } from '../src/days.ts';
import { packs, propose, readPaper, type Known, type Paper } from '../src/index.ts';
import { accountPdf, type Account } from './make/banks.ts';
import { month } from './make/month.ts';
import { writePdf, type Word } from './make/pdf-writer.ts';

const IN = packs.IN, TODAY = '2026-12-17', read = (b: Uint8Array, today = TODAY) => readPaper(b, { thread: 'here', pack: IN, today });
const M = month().account, small: Account = { ...M, txs: M.txs.slice(0, 3), to: '2026-12-02' };
const know = (s: Store): Known => ({ s, me: 'meera', pack: IN, today: TODAY });
const fresh = () => { let t = 1; const s = new Store('phone', () => t++); s.commit('meera', [T('meera', 'person', 'Meera')]); return s; };
/** A bank's table as plain words: a day, what for, out, in, balance. */
const table = (rows: string[][], above: [number, string][] = []): Uint8Array => { const at = [36, 110, 380, 460, 540], line = (y: number, cells: string[]): Word[] => cells.map((s, i) => ({ x: at[i], y, s, to: i > 1 ? 'right' as const : 'left' as const })); return writePdf({ pages: [{ words: [...above.map(([x, s]) => ({ x, y: 30, s })), ...line(60, ['Date', 'Narration', 'Withdrawal', 'Deposit', 'Balance']), ...rows.flatMap((r, i) => line(80 + i * 15, r))] }] }); };
const three = (days: string[]) => [[days[0], 'OPENING BALANCE', '', '', '1,000.00'], [days[1], 'POS A SHOP', '100.00', '', '900.00'], [days[2], 'POS B SHOP', '200.00', '', '700.00'], [days[3], 'POS C SHOP', '50.00', '', '650.00']].map((r) => r.map((c) => c || ' '));
const why = (p: Paper) => (p.ok ? 'ok' : `${p.why} ${p.because ?? ''}`.trim());

test('the two bytes that once turned 2026 into 2096: every sum held, and the paper is not read', async () => {
  // The same damage, made in the clear: the byte's place in the packed file moves whenever the fixture does.
  const f = accountPdf(small, 'lined', { plain: true }), text = Buffer.from(f).toString('latin1'); assert.ok(text.includes('24/11/26') && text.includes('02/12/2026'));
  const swap = (a: string, b: string) => read(new Uint8Array(Buffer.from(text.replaceAll(a, b), 'latin1')));
  assert.equal(why(await swap('x', 'x')), 'ok'); assert.equal(why(await swap('/11/26', '/11/96')), 'unread days'); assert.equal(why(await swap('30/11/26', '30/11/25')), 'unread days'); assert.equal(why(await swap('28/11/26', '28/19/26')), 'unread days');
  for (const [at, v] of [[2238, 229], [2238, 165]]) { const b = accountPdf(small, 'lined'); b[at] = v; const p = await read(b); if (p.ok) for (const s of p.statements) for (const l of s.lines) assert.ok(l.day >= '2026-11-18' && l.day <= '2026-12-02', l.day); }
});
test('days that cannot be right', () => {
  const span: [string, string] = ['2026-11-01', '2026-11-30'], ok = (days: string[], kind: 'account' | 'card' | 'app' = 'account', s?: [string, string]) => daysHold(days, TODAY, kind, s);
  assert.ok(ok(['2026-12-01', '2026-12-18']), 'one day of slack'); assert.ok(!ok(['2026-12-01', '2026-12-19'])); assert.ok(ok(['2026-11-03', '2026-11-03', '2026-11-01'], 'account', span), 'newest first'); assert.ok(!ok(['2026-11-01', '2026-11-05', '2026-11-03'], 'account', span)); assert.ok(ok(['2026-11-05', '2026-11-02', '2026-11-09'], 'card', span), 'a card prints its payments first');
  assert.ok(!ok(['2026-10-31', '2026-11-03'], 'account', span)); assert.ok(ok(['2026-10-20', '2026-11-03'], 'card', span), 'a shop sent it late'); assert.ok(!ok(['2026-08-20', '2026-11-03'], 'card', span)); assert.ok(!ok(['2026-11-03', '2026-12-01'], 'card', span));
  assert.ok(!ok(['2025-01-02', '2025-04-02', '2025-07-02', '2025-10-02', '2026-01-02', '2026-04-02'])); assert.ok(!ok(['2025-12-14', '2026-12-14'])); assert.ok(ok(['2023-04-03', '2024-05-05', '2026-03-29'], 'account', ['2023-04-01', '2026-03-31']), 'three years, and it says so'); assert.ok(!ok(['2026-11-03'], 'account', ['2006-11-01', '2026-11-30']));
});
test('03/04: one 17/12 on the paper settles which comes first', () => {
  const rows = (...s: string[]) => [{ page: 1, y: 0, h: 9, cells: s.map((x, i) => ({ x: i * 50, r: i * 50 + 40, s: x })) }], own = IN;
  assert.deepEqual(ordersOf(rows('03/04/26', '17/12/2026'), own), ['dmy']); assert.deepEqual(ordersOf(rows('03/04/26', '12/17/2026', '12/18/2026'), own), ['mdy']); assert.deepEqual(ordersOf(rows('03/04/26', '12/17/2026'), own), ['dmy'], 'one damaged digit does not turn a paper round'); assert.deepEqual(ordersOf(rows('03/04/26'), own), ['dmy', 'mdy']); assert.deepEqual(ordersOf(rows('04/04/26', '2 Apr 2026'), own), ['dmy']); assert.deepEqual(ordersOf(rows('06/12/26', '08/12/26', '10/12/26'), own), ['dmy']); assert.deepEqual(ordersOf(rows('05/01/26', '05/02/26', '05/03/26'), own), ['dmy', 'mdy'], 'the fifth of three months, or three days of May');
});
test('03/04 when nothing settles it: asked once, and the answer decides', async () => {
  const both = await read(table(three(['01/03/2026', '02/03/2026', '05/04/2026', '06/05/2026']))); assert.ok(both.ok && both.either?.length === 2);
  const s = fresh(), q = propose(both, know(s)); assert.deepEqual(q.records, []); assert.deepEqual(q.needs.map((n) => [n.about, n.options]), [['days', [{ key: 'dmy', day: '2026-03-02' }, { key: 'mdy', day: '2026-02-03' }]]]);
  const f = propose(both, know(s), { [q.needs[0].key]: 'mdy' }); assert.deepEqual(f.records.flatMap((r) => ('act' in r && r.act === 'do' ? [r.when.day] : [])), ['2026-02-03', '2026-05-04', '2026-06-05']);
  const one = await read(table(three(['01/12/2026', '02/12/2026', '03/12/2026', '05/12/2026']))); assert.ok(one.ok && !one.either && one.statements[0].from === '2026-12-02', 'four days of December, and not the twelfth of four months');
  const past = await read(table(three(['01/11/2026', '02/11/2026', '05/12/2026', '06/12/2026'])), '2026-12-08'); assert.ok(past.ok && past.either?.length === 2); const late = await read(table(three(['01/03/2026', '08/02/2026', '01/03/2026', '02/03/2026'])), '2026-03-05'); assert.ok(late.ok && !late.either, 'the other way round it has not happened yet');
});
test('a day that does not exist, and a lost day on a paper that prints them all, are not filled in', async () => {
  assert.equal(why(await read(table(three(['01/12/2026', '14/12/2026', '31/02/2026', '16/12/2026'])))), 'unread days'); assert.equal(why(await read(table(three(['01/12/2026', '14/12/2026', '14/12/2026', ' '])))), 'unread days');
  const group = await read(table(three(['01/12/2026', '14/12/2026', ' ', '16/12/2026']))); assert.ok(group.ok && group.statements[0].lines[1].day === '2026-12-14', 'some banks print the day once for several lines');
});
test('a line that lost its figures is counted, and a last line with no balance beside it proves nothing', async () => {
  const days = ['01/12/2026', '14/12/2026', '15/12/2026', '16/12/2026'], cut = three(days); cut[3] = ['16/12/2026', 'POS C SHOP', ' ', ' ', ' ']; const p = await read(table(cut)); assert.ok(p.ok); assert.deepEqual([p.statements[0].lines.length, p.statements[0].left, p.statements[0].to], [2, 1, '2026-12-15']);
  const bare = three(days); bare[3][4] = ' '; assert.equal(why(await read(table(bare, [[36, 'Closing Balance'], [200, '650.00']]))), 'unread sums');
});
test('a file that does not match its own checksum still reads, and nothing on it is filed without asking', async () => {
  const good = accountPdf(small), text = Buffer.from(good).toString('latin1'), at = text.lastIndexOf('\nendstream') - 1, bad = good.slice(); bad[at] ^= 1;                              // the last byte of the checksum of the page
  const [a, b] = [await read(good), await read(bad)]; assert.ok(a.ok && !a.damaged); assert.ok(b.ok && b.damaged); assert.deepEqual(b.statements, a.statements);
  const s = fresh(), q = propose(b, know(s)); assert.deepEqual([q.records, q.needs.map((n) => [n.about, n.options.map((o) => o.key)])], [[], [['damaged', ['file', 'leave']]]]); const key = q.needs[0].key;
  assert.deepEqual([propose(b, know(s), { [key]: 'leave' }).records, propose(b, know(s), { [key]: 'leave' }).needs], [[], []]); assert.equal(propose(b, know(s), { [key]: 'file' }).counts.added, 3);
  for (const o of [{ plain: true as const }, { lock: { with: 'aes-128' as const, password: '' } }]) { const p = await read(accountPdf(small, 'lined', o)); assert.ok(p.ok && !p.damaged, 'no checksum to see: as before'); }
});
test('a gap between two papers is said', async () => {
  const part = (from: string, to: string): Account => { const before = M.txs.filter((t) => t.day < from).reduce((n, t) => n + t.n, 0); return { ...M, from, to, opening: M.opening + before, txs: M.txs.filter((t) => t.day >= from && t.day <= to) }; }, s = fresh();
  const file = async (from: string, to: string) => { const f = propose(await read(accountPdf(part(from, to))), know(s)); assert.deepEqual(f.needs, []); s.commit('meera', f.records); return f.gaps.map((g) => [g.from, g.to]); };
  assert.deepEqual(await file('2026-11-18', '2026-11-30'), []); assert.deepEqual(await file('2026-12-06', '2026-12-10'), [['2026-12-01', '2026-12-05']]); assert.deepEqual(await file('2026-12-11', '2026-12-17'), []); assert.deepEqual(await file('2026-12-01', '2026-12-05'), []);
  assert.deepEqual(propose(await read(accountPdf(M)), know(meera())).gaps, [], 'the first paper has no neighbour');
});
