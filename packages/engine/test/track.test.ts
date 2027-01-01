// What the pages of Track draw beyond their figures: gaps, marks, committed payments, the weeks of something counted, and the days no statement covers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rec } from '@vidura/core';
import { demoEngine } from '../src/demo.ts';
import { missing } from '../src/answers/drawing.ts';
import { createEngine } from './ai.ts';
import type { Host } from '../src/host.ts';

const put = (e: Host, ...r: Rec[]) => { e.change(() => e.store.commit(e.ctx().w.me, r)); };
const empty = () => createEngine({ clock: () => Date.parse('2026-12-17T11:12:00Z'), random: (n) => Uint8Array.from({ length: n }, () => Math.floor(Math.random() * 256)), zone: 'Asia/Kolkata', locale: 'en-IN' });
const page = async (e: Host, p: 'goals' | 'money' | 'body' | 'time') => e.once('track', { page: p }), card = async (e: Host, p: 'goals' | 'money' | 'body' | 'time', id: string) => (await page(e, p)).groups.flatMap((g) => g.cards).find((k) => k.id === id)!;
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
  const d = (await card(demoEngine(), 'body', 'steps')).drawing!; assert.equal(d.lived.length, 2); assert.equal(d.gaps!.length, 1); assert.equal(d.gaps![0].text, 'no data'); assert.equal(d.gaps![0].said, 'No data from Mon 9 Nov to Fri 13 Nov.'); assert.ok(d.said!.includes(d.gaps![0].said));
  assert.equal(d.gaps![0].from, d.lived[0].at(-1)!.x); assert.equal(d.gaps![0].to, d.lived[1][0].x); assert.ok(d.lived.flat().every((p) => p.value !== '0'));
});
test('a line that stopped does not run on to now', async () => {
  const e = demoEngine(); put(e, line('pulse', 'Pulse', 'count', 'mean'), ...['01', '02', '03', '04', '05', '06'].map((d) => read('pulse', `2026-11-${d}`, 60, 'count'))); const k = await e.once('line', { id: 'pulse' });
  assert.ok(k.drawing!.lived.flat().at(-1)!.x < k.drawing!.now); assert.equal(k.drawing!.gaps!.at(-1)!.to, k.drawing!.now); assert.match(k.drawing!.said!, /No data from Sat 7 Nov to today/);
});
test('in its first weeks a line is drawn by the day, so three readings are a line and not a dot', async () => {
  const e = empty(); put(e, line('weight', 'Weight', 'g', 'level'), line('calm', 'Calm', 'min', 'mean'), ...['14', '15', '16'].flatMap((d, i) => [read('weight', `2026-12-${d}`, 64_000 + i * 100, 'g'), read('calm', `2026-12-${d}`, 20 + i * 5, 'min')]));
  for (const id of ['weight', 'calm']) assert.equal((await card(e, 'body', id)).drawing!.lived.flat().length, 3, id);
  put(e, line('new', 'New', 'min', 'mean'), read('new', '2026-12-16', 20, 'min'), read('new', '2026-12-17', 25, 'min')); const k = await card(e, 'body', 'new'); assert.equal(k.drawing!.lived.flat().length, 2, 'two are joined');
});
test('Money draws what was spent by the week, what is put away and what is owed, and below now only what has a day', async () => {
  const e = demoEngine(), [spending, away, loan] = (await page(e, 'money')).groups[0].cards; assert.deepEqual([spending.name, away.name, loan.name], ['Spending', 'Put away', 'Car loan']); assert.deepEqual([spending.value, away.value, loan.value], ['₹31,600 in Dec', '₹5,000 a month', '₹2.1L left']);
  assert.deepEqual(spending.drawing!.marks.map((m) => m.name), ['Bills', 'Rent', 'Rent', 'Rent']); assert.equal(spending.drawing!.path, undefined, 'spending is not forecast'); assert.deepEqual(spending.drawing!.marks[1], { x: spending.drawing!.months[3].x, ahead: true, when: '1 Jan', name: 'Rent', text: '1 Jan · Rent, ₹22,000' });
  assert.deepEqual(away.drawing!.marks.map((m) => m.name), ['₹5,000', '₹5,000', '₹5,000']); assert.deepEqual(loan.drawing!.ends, ['clears', 'Aug 2027']); assert.equal((await e.once('haveOwe', {})).owe.find((r) => r.id === 'loan')!.note, 'clears August 2027');
  const owed = loan.drawing!.lived[0]; assert.ok(owed[0].y > owed.at(-1)!.y, 'what is owed grows less towards the left'); assert.ok(loan.drawing!.path!.every((p, i, all) => !i || p.y < all[i - 1].y)); assert.equal(owed[0].value, '₹2,88,750 left');
  // The last point is the seven days up to now, and a week nobody noted anything in is a break and not a zero.
  const at = spending.drawing!.lived.flat().at(-1)!; assert.equal(at.value, '₹7,548'); assert.equal(at.x, spending.drawing!.now);
});
test('the first money entry is one dot on Now, and no month is made of it', async () => {
  const e = empty(); await e.say('Paid 600 for dinner'); const t = await page(e, 'money'), k = t.groups[0].cards[0]; assert.deepEqual(k.drawing!.lived.flat().map((p) => p.x), [k.drawing!.now]); assert.match(t.line!, /I will say where the month went once there is a month/);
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
  const e = demoEngine(), f = await e.once('line', { id: 'fund' }); assert.deepEqual(f.asks, [{ id: 'q-hotstar', name: 'Hotstar renews tomorrow', right: 'your call', tone: 'attention', go: { to: 'bell' } }]); assert.equal(f.kindsTitle, 'Where December went'); assert.deepEqual(f.links!.map((r) => r.go), [{ to: 'entries', line: 'fund' }, { to: 'track', page: 'money' }]);
  await e.run({ do: 'answer', id: 'q-hotstar', key: 'way:1' }); assert.equal((await e.once('line', { id: 'fund' })).asks, undefined); assert.equal((await e.once('line', { id: 'deep' })).asks, undefined);
});
test('something counted has twelve weeks: noted, none noted, and not counted yet', async () => {
  const e = demoEngine(); put(e, line('migraine', 'Migraine', 'count', 'sum'), ...['2026-10-20', '2026-12-05', '2026-12-14'].map((d) => read('migraine', d, 1, 'count', d === '2026-12-14' ? { when: { day: d, start: `${d}T15:00`, minutes: 300 } } : {})));
  const t = await page(e, 'body'), k = t.groups[0].cards[0]; assert.equal(k.id, 'migraine');
  assert.deepEqual(k.weeks!.map((w) => w.is), ['before', 'before', 'before', 'noted', 'none', 'none', 'none', 'none', 'none', 'noted', 'none', 'noted']); assert.deepEqual(k.months, ['October', 'November', 'December']); assert.equal(k.note, 'Last one: Monday 14 December, about five hours.');
});
test('the cycle ahead is "your usual", and only when the past ones were regular', async () => {
  const e = demoEngine(), k = await card(e, 'body', 'cycle'); assert.deepEqual(k.drawing!.blocks!.map((b) => !!b.ahead), [false, false, false, true, true]); assert.deepEqual(k.drawing!.ends, ['near 4 Jan']); put(e, read('cycle', '2026-11-20', 1, 'cycle')); const odd = await card(e, 'body', 'cycle'); assert.ok(odd.drawing!.blocks!.every((b) => !b.ahead)); assert.equal(odd.drawing!.ends, undefined);
});
test('Body: medicines of today with the ones for when needed, what needs a day first, and papers by their number', async () => {
  const e = demoEngine(); assert.deepEqual((await page(e, 'body')).medicines, [], 'nothing is due, so the inhaler does not stand there alone'); assert.deepEqual((await page(e, 'body')).coming.map((r) => [r.name, r.right, r.tone]), [['Book the dentist', 'no day yet', 'attention']]); assert.deepEqual((await e.once('health', {})).coming.map((r) => r.name), ['Book the dentist', 'Blood test']);
  put(e, line('bp', 'Blood pressure tablet', 'dose', 'sum'), { id: 'bpday', role: 'rhythm', name: 'Tablet', by: 'meera', via: 'said', serves: 'bp', give: 'skip', rule: { freq: 'day', from: '2026-12-17', at: '08:00' }, does: [{ thing: 'bp', kind: 'reads', n: 1, unit: 'dose' }] }); const m = (await page(e, 'body')).medicines!; assert.deepEqual(m.map((r) => [r.name, r.right]), [['Blood pressure tablet', 'not marked'], ['Inhaler', 'when needed']]);
  const f = empty(); put(f, { id: 'p1', role: 'file', name: 'Report', by: 'me', via: 'said', page: 'body', file: { type: 'application/pdf', size: 10 } }); assert.deepEqual((await page(f, 'body')).rows, [{ id: 'health', name: 'Papers', right: '1', go: { to: 'health' } }]);
});
test('Track opens on the first page that has something, and its four words always stand there (#184)', async () => {
  const e = empty(); const FOUR = ['goals', 'money', 'body', 'time']; assert.deepEqual([(await e.once('track', {})).page, (await e.once('track', {})).pages], ['goals', FOUR]); put(e, line('w', 'Weight', 'g', 'level'), read('w', '2026-12-16', 64_000, 'g')); const t = await e.once('track', {}); assert.deepEqual([t.page, t.pages], ['body', FOUR]);
  put(e, { id: 'g', role: 'goal', name: 'Learn to swim', by: 'me', via: 'said' }); const g = await e.once('track', {}); assert.equal(g.page, 'goals'); assert.deepEqual(g.groups.map((x) => [x.name, x.go, x.cards.map((k) => [k.value, k.empty])]), [['Learn to swim', { to: 'goal', id: 'g' }, [['nothing yet', true]]]]);          // a goal with no line is still a goal
});
test('one payment at a time is asked about, with the kinds this person uses, and the answer sorts it', async () => {
  const e = demoEngine(), loose = (id: string, day: string) => ({ id, act: 'do' as const, by: 'meera', via: 'read' as const, state: 'done' as const, text: id, when: { day }, effects: [{ thing: 'account', kind: 'moves' as const, n: -900_00, unit: 'INR' }, { thing: 'unsorted', kind: 'moves' as const, n: 900_00, unit: 'INR' }] });
  put(e, { id: 'unsorted', role: 'line', name: 'Not sorted yet', by: 'meera', via: 'read', parent: 'spending', line: { unit: 'INR', shape: 'sum', kind: 'spend' } }, loose('Kiosk', '2026-12-16'), loose('Stall', '2026-12-10')); const rows = async () => (await e.once('entries', {})).groups.flatMap((g) => g.rows);
  const asks = (await rows()).filter((r) => r.asks); assert.deepEqual(asks.map((r) => r.name), ['Kiosk']); assert.deepEqual(asks[0].asks!.options.map((o) => o.label), ['Food', 'Travel', 'Bills']); assert.equal(asks[0].note, 'Vidura is not sure');
  assert.ok((await e.run({ do: 'edit', id: 'Kiosk', set: { into: 'food' } })).ok); assert.deepEqual((await rows()).filter((r) => r.asks).map((r) => r.name), ['Stall']); assert.equal((await rows()).find((r) => r.name === 'Kiosk')!.note, 'Food');
});
test('entries lead to the month before and the month after, and no further than there is something', async () => {
  const e = demoEngine(), dec = await e.once('entries', { line: 'spending' }), nov = await e.once('entries', { line: 'spending', month: '2026-11' }); assert.equal(dec.month, 'December'); assert.deepEqual(dec.before, { id: '2026-11', name: 'November', go: { to: 'entries', line: 'spending', month: '2026-11' } }); assert.equal(dec.after, undefined); assert.deepEqual(nov.after!.go, { to: 'entries', line: 'spending' });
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
test('a line’s own page begins where its readings do, and work hours are shares of all of them', async () => {
  assert.ok((await demoEngine().once('line', { id: 'steps' })).drawing!.lived[0][0].x < 0.15); const w = (await demoEngine().once('timeWeek', {})).work!; assert.ok(Math.abs(w.bars!.reduce((n, b) => n + b.share, 0) - 1) < 1e-9);
});
test('what is put away is one figure and one line: the rate, or the month itself when it was another', async () => {
  const e = demoEngine(), k = await card(e, 'money', 'mf'); assert.deepEqual([k.name, k.value, k.note], ['Put away', '₹5,000 a month', '₹3,42,000']); assert.equal(new Set(k.drawing!.lived.flat().map((p) => p.value)).size, 1);
  put(e, { id: 'extra', act: 'do', by: 'meera', via: 'said', state: 'done', when: { day: '2026-12-16' }, effects: [{ thing: 'account', kind: 'moves', n: -3_000_00, unit: 'INR' }, { thing: 'mf', kind: 'moves', n: 3_000_00, unit: 'INR' }] } as Rec); const more = await card(e, 'money', 'mf'); assert.equal(more.value, '₹8,000 in Dec'); assert.equal(more.drawing!.lived.flat().at(-1)!.value, '₹8,000');
});
test('Body says what changed, and not a word about a weight nobody asked to follow', async () => {
  const days = ['2026-10-05', '2026-10-20', '2026-12-14'], put2 = async (via: 'said' | 'measured') => { const e = empty(); put(e, { ...line('w', 'Weight', 'g', 'level'), via } as Rec, ...days.map((d, i) => read('w', d, 65_000 + i * 1_000, 'g', { via: 'measured' }))); return (await page(e, 'body')).line; };
  assert.equal(await put2('said'), 'Weight is 2 kg higher than in October.'); assert.equal(await put2('measured'), undefined, 'a scale that sends weights is not somebody who asked');
});
test('Every entry says where its entries come from, and mail is not read, so it is not named', async () => {
  const v = await demoEngine().once('entries', {}); assert.match(v.line!, /statements/); assert.doesNotMatch(v.line!, /mail/);
});
const dose = (id: string, name: string, more: object = {}): Rec => ({ ...line(id, name, 'dose', 'sum'), ...more }) as Rec, daily = (id: string, more: object = {}): Rec => ({ id: `${id}day`, role: 'rhythm', name: id, by: 'me', via: 'said', serves: id, give: 'skip', rule: { freq: 'day', from: '2026-12-01', at: '08:00', ...more }, does: [{ thing: id, kind: 'reads', n: 1, unit: 'dose' }] }) as Rec;
test('"Medicines today" stands under Body for somebody who has one due, and never on Goals (#142)', async () => {
  const e = empty(); assert.deepEqual((await e.once('track', {})).medicines ?? [], [], 'nobody has said a medicine'); assert.ok(!(await e.once('track', {})).rows.length);
  put(e, dose('inhaler', 'Inhaler')); assert.deepEqual((await e.once('track', {})).medicines ?? [], [], 'nothing waits for one that is taken when it is needed');
  put(e, dose('bp', 'BP tablet'), daily('bp'), dose('weekly', 'Vitamin D'), daily('weekly', { freq: 'week', days: [7] }));
  const t = await e.once('track', {}); assert.deepEqual(t.medicines!.map((r) => [r.name, r.right]), [['BP tablet', 'not marked'], ['Inhaler', 'when needed']]); assert.equal(t.line, undefined, 'and nobody is told to name a line');
  await e.run({ do: 'tick', id: t.medicines![0].id, done: true }); assert.notEqual((await e.once('track', {})).medicines![0].right, 'not marked', 'what is marked is said there');
  // Goals never has them: without a goal it is the empty page that everybody has, and with one Track opens there (the owner, 1 January 2027).
  const none = await e.once('track', { page: 'goals' }); assert.deepEqual([t.page, none.medicines, none.groups, none.rows, none.line], ['body', undefined, [], [], undefined]); assert.deepEqual(none.frame, (await empty().once('track', { page: 'goals' })).frame);
  await e.say('Lunch 400'); assert.equal((await e.once('track', {})).medicines!.length, 2); put(e, { id: 'g', role: 'goal', name: 'Swim a mile', by: 'me', via: 'said' }); const g = await e.once('track', {}); assert.deepEqual([g.page, g.medicines, g.groups.map((x) => x.name)], ['goals', undefined, ['Swim a mile']]); assert.equal((await e.once('track', { page: 'body' })).medicines!.length, 2);
});
test('a medicine that is not due today is not lost: Track leads to all of them, with their hours, also one that is over (#142)', async () => {
  const e = empty(); put(e, dose('weekly', 'Vitamin D'), daily('weekly', { freq: 'week', days: [7] }), dose('old', 'Azithral'), daily('old', { until: '2026-12-10' }));
  const t = await e.once('track', {}); assert.deepEqual(t.medicines, [], 'nothing is due'); assert.deepEqual(t.rows, [{ id: 'health', name: 'Health record', note: 'Medicines', go: { to: 'health' } }]);
  assert.deepEqual((await e.once('health', {})).medicines.map((r) => r.go), [{ to: 'medicines' }]); const all = await e.once('medicines', {}); assert.deepEqual([all.now.map((r) => r.name), all.earlier.map((r) => r.name)], [['Vitamin D'], ['Azithral']]); assert.match(all.now[0].often, /08:00/); assert.equal(all.earlier[0].since, '1 Dec to 10 Dec 2026');
});
test('one reading of a line under a goal is one dot, and has its day', async () => {
  const e = empty(); put(e, { id: 'g', role: 'goal', name: 'Swim a mile', by: 'me', via: 'said' }, line('swim', 'Swimming', 'min', 'mean', { parent: 'g' }), read('swim', '2026-12-14', 30, 'min'));
  const [k] = (await e.once('track', {})).groups[0].cards; assert.deepEqual([k.note, k.drawing!.lived.flat().length], ['Mon 14', 1]);
});
