// What the pages of Track draw beyond their figures: gaps, marks, committed payments, the weeks of something counted, and the days no statement covers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { missing } from '../src/answers/drawing.ts';
import { createEngine, type Host } from '../src/host.ts';

const put = (e: Host, ...r: Rec[]) => { e.change(() => e.store.commit(e.ctx().w.me, r)); };
const empty = () => createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)), zone: 'Asia/Kolkata', locale: 'en-IN' });
/** What a line's own page draws. */
const card = async (e: Host, id: string) => e.once('line', { id });
const line = (id: string, name: string, unit: string, shape: 'level' | 'sum' | 'mean', more: object = {}): Rec => ({ id, role: 'line', name, by: 'me', via: 'said', page: 'body', line: { unit, shape, kind: 'body' }, ...more }) as Rec;
const read = (thing: string, day: string, n: number, unit: string, more: object = {}): Rec => ({ id: `${thing}@${day}`, act: 'do', by: 'me', via: 'said', state: 'done', when: { day }, effects: [{ thing, kind: 'reads', n, unit }], ...more }) as Rec;

test('a gap is told by the line’s own pace: five days for one that is read daily, three weeks for one that is read weekly', () => {
  const day = (n: number) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10);
  assert.deepEqual(missing([0, 1, 2, 7, 8].map(day), day(9)), []);                      // four days without are a long weekend
  assert.deepEqual(missing([0, 1, 2, 8, 9].map(day), day(9)), [{ from: day(3), to: day(7) }]);
  assert.deepEqual(missing([0, 7, 14, 28, 35].map(day), day(37)), []); assert.deepEqual(missing([0, 7, 14, 42].map(day), day(43)), [{ from: day(15), to: day(41) }]);
  assert.deepEqual(missing([0, 1, 2].map(day), day(20)), [{ from: day(3), to: day(20) }]); assert.deepEqual(missing([], day(20)), []);          // and one that stops is not still going on
});
test('five days that nobody measured break the line, are named, and are never a zero', async () => {
  const d = (await card(demoEngine(), 'steps')).drawing!; assert.equal(d.lived.length, 2); assert.equal(d.gaps!.length, 1); assert.equal(d.gaps![0].text, 'no data'); assert.equal(d.gaps![0].said, 'No data from Mon 9 Nov to Fri 13 Nov.'); assert.ok(d.said!.includes(d.gaps![0].said));
  assert.equal(d.gaps![0].from, d.lived[0].at(-1)!.x); assert.equal(d.gaps![0].to, d.lived[1][0].x); assert.ok(d.lived.flat().every((p) => p.value !== '0'));
});
test('a line that stopped does not run on to now', async () => {
  const e = demoEngine(); put(e, line('pulse', 'Pulse', 'count', 'mean'), ...['01', '02', '03', '04', '05', '06'].map((d) => read('pulse', `2026-11-${d}`, 60, 'count'))); const k = await e.once('line', { id: 'pulse' });
  assert.ok(k.drawing!.lived.flat().at(-1)!.x < k.drawing!.now); assert.equal(k.drawing!.gaps!.at(-1)!.to, k.drawing!.now); assert.match(k.drawing!.said!, /No data from Sat 7 Nov to today/);
});
test('in its first weeks a line is drawn by the day, so three readings are a line and not a dot', async () => {
  const e = empty(); put(e, line('weight', 'Weight', 'g', 'level'), line('calm', 'Calm', 'min', 'mean'), ...['14', '15', '16'].flatMap((d, i) => [read('weight', `2026-12-${d}`, 64_000 + i * 100, 'g'), read('calm', `2026-12-${d}`, 20 + i * 5, 'min')]));
  for (const id of ['weight', 'calm']) assert.equal((await card(e, id)).drawing!.lived.flat().length, 3, id);
  put(e, line('new', 'New', 'min', 'mean'), read('new', '2026-12-16', 20, 'min'), read('new', '2026-12-17', 25, 'min')); const k = await card(e, 'new'); assert.match(k.text, /2 so far\. A line needs a few more\.$/); assert.equal(k.drawing, undefined);
});
test('a deposit is a step on its day, and nothing is drawn as put in before it', async () => {
  const d = (await demoEngine().once('line', { id: 'fund' })).drawing!, p = d.path!; assert.equal(p[0].x, d.now); for (let i = 1; i < p.length; i++) assert.ok(p[i].x === p[i - 1].x || p[i].y === p[i - 1].y, 'down or across, never both'); assert.deepEqual([p.at(-1)!.x, p.at(-1)!.y], [d.target!.x, d.target!.y]);
  assert.deepEqual(d.marks.map((m) => [m.when, m.name, !!m.ahead]), [['31 Oct', 'put in ₹14,000', false], ['15 Nov', 'put in ₹14,000', false], ['30 Nov', 'put in ₹12,000', false], ['31 Dec', 'put in ₹15,000', true], ['31 Jan', 'put in ₹15,000', true], ['28 Feb', 'put in ₹16,000', true]]); assert.deepEqual([d.target!.value, d.target!.full], ['₹1.2L', '₹1,20,000 · 14 Mar']);
  for (const m of d.marks) { const on = [...d.lived.flat(), ...p].filter((q) => Math.abs(q.x - m.x) < 1e-9).map((q) => q.y); assert.ok(on.includes(m.y!), `${m.text} lies on the line`); }
});
test('marks that would lie on each other are one, with its count, and every one of them is still said', async () => {
  const e = demoEngine(); for (let i = 0; i < 3; i++) put(e, { id: `x${i}`, act: 'do', by: 'meera', via: 'said', state: 'done', when: { day: `2026-12-${10 + i}` }, effects: [{ thing: 'account', kind: 'moves', n: -100_00, unit: 'INR' }, { thing: 'fund', kind: 'moves', n: 100_00, unit: 'INR' }] });
  const m = (await e.once('line', { id: 'fund' })).drawing!.marks.find((x) => x.name === '3 entries')!; assert.equal(m.when, '10 Dec to 12 Dec'); assert.equal(m.text.split('; ').length, 3);
});
test('a step is a mark with what came of it, and the one in play stands out', async () => {
  const d = (await demoEngine().once('line', { id: 'deep' })).drawing!; assert.deepEqual(d.marks.map((m) => [m.when, m.name, m.note, m.plan]), [['17 Nov', 'No phone before lunch', 'Kept on 7 of 20 days', undefined], ['8 Dec · made smaller', 'Phone stays in the hall till 11:00', undefined, true]]);
});
test('a line says which question waits on it, and leads to its entries and to Money', async () => {
  const e = demoEngine(), f = await e.once('line', { id: 'fund' }); assert.deepEqual(f.asks, [{ id: 'q-hotstar', name: 'Hotstar renews tomorrow', right: 'your call', tone: 'attention', go: { to: 'bell' } }]); assert.equal(f.kindsTitle, 'Where December went'); assert.doesNotMatch(JSON.stringify(f), /"to":"entries"|"page":"money"/, 'no way to a page that rests (#142)');
  await e.run({ do: 'answer', id: 'q-hotstar', key: 'way:1' }); assert.equal((await e.once('line', { id: 'fund' })).asks, undefined); assert.equal((await e.once('line', { id: 'deep' })).asks, undefined);
});
test('the cycle ahead is "your usual", and only when the past ones were regular', async () => {
  const e = demoEngine(), k = await card(e, 'cycle'); assert.deepEqual(k.drawing!.blocks!.map((b) => !!b.ahead), [false, false, false, true, true]); assert.deepEqual(k.drawing!.ends, ['near 4 Jan']); put(e, read('cycle', '2026-11-20', 1, 'cycle')); const odd = await card(e, 'cycle'); assert.ok(odd.drawing!.blocks!.every((b) => !b.ahead)); assert.equal(odd.drawing!.ends, undefined);
});
test('in the week, work hours that have begun are lived and not planned, and the hours read 06, 09, 12', async () => {
  const w = await demoEngine().once('week', { day: '2026-12-17' }), work = w.days.map((d) => d.blocks.find((b) => b.id.startsWith('hours@'))?.kind); assert.deepEqual(work, ['done', 'done', 'done', 'done', 'fixed', undefined, undefined]); assert.deepEqual(w.hours.map((h) => h.label), ['06', '09', '12', '15', '18', '21']); assert.equal(w.hours[0].at, (6 - +w.from.slice(0, 2)) * 60);
  const next = await demoEngine().once('week', { day: '2026-12-21' }); assert.ok(next.days.every((d) => d.blocks.every((b) => b.kind !== 'done')));
});
test('a deposit is one straight step on its own day', async () => {
  const d = (await demoEngine().once('line', { id: 'fund' })).drawing!, ps = d.lived.flat(); for (const [i, p] of ps.entries()) if (i && p.y !== ps[i - 1].y) assert.equal(p.x, ps[i - 1].x, `it slopes to ${p.at}`);
});
test('a goal that is years away is drawn whole on its own page, in years, and ends at the figure beside it', async () => {
  const g = await demoEngine().once('goal', { id: 'home' }), k = g.cards[0]; assert.equal(k.drawing!.years, true); assert.deepEqual(k.drawing!.months.map((m) => m.text), ['2026', '2027', '2028']); assert.ok(k.drawing!.target); assert.equal(k.drawing!.lived.flat().at(-1)!.value, k.value); assert.match(g.line!, /is planned for Home together is ₹10,80,000 short for 30 June 2028/);
  assert.equal((await demoEngine().once('goal', { id: 'goa' })).cards[0].drawing!.years, undefined);
});
test('a payment that is still to come is not called paid', async () => {
  const ms = (await demoEngine().once('line', { id: 'loan' })).drawing!.marks; assert.ok(ms.some((m) => m.ahead) && ms.some((m) => !m.ahead)); for (const m of ms) assert.equal(/paid/.test(m.text), !m.ahead, m.text);
});
test('a line’s own page begins where its readings do', async () => {
  assert.ok((await demoEngine().once('line', { id: 'steps' })).drawing!.lived[0][0].x < 0.15);
});
const dose = (id: string, name: string, more: object = {}): Rec => ({ ...line(id, name, 'dose', 'sum'), ...more }) as Rec, daily = (id: string, more: object = {}): Rec => ({ id: `${id}day`, role: 'rhythm', name: id, by: 'me', via: 'said', serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-01', at: '08:00', ...more }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }] }) as Rec;
test('"Medicines today" stands on Track for somebody who has one due, and for nobody else (#142)', async () => {
  const e = empty(); assert.equal((await e.once('track', {})).medicines, undefined, 'nobody has said a medicine'); assert.ok(!(await e.once('track', {})).rows.length);
  put(e, dose('inhaler', 'Inhaler')); assert.equal((await e.once('track', {})).medicines, undefined, 'nothing waits for one that is taken when it is needed');
  put(e, dose('bp', 'BP tablet'), daily('bp'), dose('weekly', 'Vitamin D'), daily('weekly', { freq: 'week', days: [7] }));
  const t = await e.once('track', {}); assert.deepEqual(t.medicines!.map((r) => [r.name, r.right]), [['BP tablet', 'not marked'], ['Inhaler', 'when needed']]); assert.equal(t.line, undefined, 'and nobody is told to name a line'); assert.deepEqual(t.examples, []);
  await e.run({ do: 'tick', id: t.medicines![0].id, done: true }); assert.notEqual((await e.once('track', {})).medicines![0].right, 'not marked', 'what is marked is said there');
});
test('a medicine that is not due today is not lost: Track leads to all of them, with their hours, also one that is over (#142)', async () => {
  const e = empty(); put(e, dose('weekly', 'Vitamin D'), daily('weekly', { freq: 'week', days: [7] }), dose('old', 'Azithral'), daily('old', { until: '2026-12-10' }));
  const t = await e.once('track', {}); assert.equal(t.medicines, undefined, 'nothing is due'); assert.deepEqual(t.rows, [{ id: 'medicines', name: 'Medicines', right: '2', go: { to: 'health' } }]);
  const all = await e.once('health', {}); assert.deepEqual(all.medicines.map((r) => r.name), ['Vitamin D', 'Azithral']); assert.match(all.medicines[0].note!, /08:00/); assert.match(all.medicines[1].note!, /over/); assert.deepEqual(Object.keys(all), ['medicines'], 'nothing of a health record');
});
test('one reading of a line under a goal is shown with its day, and is no line yet', async () => {
  const e = empty(); put(e, { id: 'g', role: 'goal', name: 'Swim a mile', by: 'me', via: 'said' }, line('swim', 'Swimming', 'min', 'mean', { parent: 'g' }), read('swim', '2026-12-14', 30, 'min'));
  const [k] = (await e.once('track', {})).groups[0].cards; assert.deepEqual([k.note, k.tooFew], ['Mon 14', '1 so far. A line needs a few more.']);
});
test('what somebody counts is a row: its name, the last figure and its day, and not a sentence about it; money, a lab and what a phone measured are none (#142)', async () => {
  const e = empty(); assert.ok((await e.once('track', {})).examples.length);
  put(e, line('w', 'Weight', 'g', 'level'), read('w', '2026-12-10', 66_000, 'g'), read('w', '2026-12-16', 64_000, 'g'), line('calls', 'Sales calls', 'count', 'sum'), line('steps', 'Steps', 'count', 'mean', { via: 'measured' }), { ...line('acc', 'Salary account', 'INR', 'level'), page: 'money', line: { unit: 'INR', shape: 'level', kind: 'account' } } as Rec, line('lab:tsh', 'TSH', 'µIU/mL', 'level', { via: 'read', decimals: 6 }));
  const t = await e.once('track', {}); assert.deepEqual(t.rows.map((r) => [r.name, r.right, r.note]), [['Weight', '64 kg', 'Wed 16'], ['Sales calls', 'nothing noted yet', undefined]]); assert.equal(t.line, undefined);
  put(e, { id: 'g', role: 'goal', name: 'Learn to swim', by: 'me', via: 'said' }); assert.deepEqual((await e.once('track', {})).rows[0], { id: 'g', name: 'Learn to swim', go: { to: 'goal', id: 'g' } }, 'a goal with no line is still a goal');
});
