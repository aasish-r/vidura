import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at, H, IST, meera, rs, T, TODAY, world } from '../src/meera.ts';
import { became, bell, committed, day, goal, haveOwe, known, ledger, noDay, planWeek, spending, thread, used, whatNow } from '../src/screens.ts';
import { instant } from '../src/time.ts';
import { weigh } from '../src/futures.ts';
import type { Happening, Thing } from '../src/schema.ts';
import { ASK } from './search-data.ts';

const s = meera(), w = { ...world(s), now: instant('2026-12-17T16:40', IST) }, names = (x: { name: string }[]) => x.map((t) => t.name), label = (h: Happening) => h.text ?? s.thing(h.thing!).name;
test('Main: the day in order, sleep at both ends', () => { const d = day(w, TODAY); assert.deepEqual(d.above.map(label), ['Slept', 'Run', 'Deep work', 'Meetings']); assert.deepEqual(d.noHour.map(label), ['Pay the electricity bill']); assert.deepEqual(d.below.map(label).filter((x) => x !== 'Work'), ['Review: Q4 plan', 'Dinner', 'Call Amma', 'Wind down', 'Sleep']); });
test('a planned hour that has passed is not marked, which is not the same as not done', () => { const q = meera(), y = '2026-12-16'; q.commit('meera', [H(at(y, '10:00', 30), { id: 'p', text: 'Call the bank' }), H(at(y, '11:00', 30), { id: 'n', text: 'Gym', state: 'skipped' })]); const d = day({ ...world(q) }, y); assert.ok(d.notMarked.some((h) => h.id === 'p')); assert.ok(![...d.above, ...d.below, ...d.notMarked].some((h) => h.id === 'n')); assert.ok(!d.above.some((h) => h.id === 'p')); });
test('WhatNow: the bill, then the form; the clinic is shut; and 55 minutes stay clear, not fifty', () => { const n = whatNow(w); assert.deepEqual(names(n.can), ['Pay the electricity bill', 'Passport form']); assert.deepEqual(names(n.shut), ['Book the dentist']); assert.equal(n.left, 55); });
test('Bell: two things', () => { assert.deepEqual(names(bell(s, 'meera', TODAY) as Thing[]), ['Hotstar renews tomorrow', 'Passport form']); });
test('Hotstar: renewing costs December\'s deposit ₹1,499; letting it lapse costs nothing on any line', () => { const q = s.thing('q-hotstar').question!, [a, b] = q.ways.map((p) => weigh(w, p)); assert.deepEqual(a.costs.map((c) => c.k === 'fund' && [c.n, c.due]), [[rs(1499), '2026-12-31']]); assert.deepEqual(b.costs, []); assert.ok(b.fits); });
test('Money: December 31,600, and where it went', () => { const m = spending(s, '2026-12-01', '2026-12-17'); assert.equal(m.total, rs(31_600)); assert.deepEqual(m.by.map((x) => [x.t.name, x.v! / 100]), [['Bills', 12_300], ['Food', 9_400], ['Shopping', 6_800], ['Travel', 3_100]]); assert.equal(spending(s, '2026-07-01', '2026-07-31').total, null, 'a month with no entries is unknown, not zero'); assert.deepEqual(committed(s, 'mf', '2026-12-18', '2027-03-20').map((x) => x.day), ['2027-01-15', '2027-02-15', '2027-03-15']); });
test('HaveOwe', () => { const h = haveOwe(s, '2026-12-17'), v = (n: string) => [...h.have, ...h.owe].find((x) => x.t.name === n)!.v / 100; assert.deepEqual([v('Salary account'), v('Goa fund'), v('Mutual funds'), v('Car loan'), v('Credit card')], [48_200, 74_000, 342_000, -210_000, -12_300]); });
test('Goal: 3h 20m over two evenings, nobody typed the sum', () => { const g = goal(s, 'goa'); assert.deepEqual(g.time, { n: 200, times: 2 }); assert.deepEqual(names(g.lines), ['Goa fund']); assert.equal(g.tasks.filter((t) => t.state === 'open').length, 3); assert.equal(g.notes.length, 2); assert.deepEqual(g.money, { n: rs(2350), times: 2 }); });
test('Money in two currencies is never added: not in a month, and not in what went into a goal', () => {
  const q = meera(); q.commit('meera', [T('trip', 'goal', 'Lisbon'), H({ day: TODAY }, { id: 'e1', state: 'done', text: 'Hotel', effects: [{ thing: 'trip', kind: 'serves', n: 4000, unit: 'EUR' }, { thing: 'food', kind: 'moves', n: 4000, unit: 'EUR' }] }), H({ day: TODAY }, { id: 'e2', state: 'done', text: 'Tram', effects: [{ thing: 'trip', kind: 'serves', n: 300, unit: 'EUR' }] }), H({ day: TODAY }, { id: 'e3', state: 'done', text: 'Visa', effects: [{ thing: 'trip', kind: 'serves', n: rs(900), unit: 'INR' }] })]);
  const g = goal(q, 'trip'); assert.deepEqual(g.money, { n: rs(900), times: 1 }); assert.deepEqual([...g.other], [['EUR', 4300]]);
  const m = spending(q, '2026-12-01', '2026-12-17'); assert.equal(m.unit, 'INR'); assert.equal(m.total, rs(31_600)); assert.deepEqual([...m.other], [['EUR', 4000]]);
});
test('GroupTask: the thread', () => { assert.deepEqual(thread(s, 'cake').map((h) => h.by), ['divya', 'kiran']); });
test('Said: what a sentence became', () => { const q = meera(); q.commit('meera', [H({ day: TODAY }, { id: 'lunch', from: [{ id: 'said2', as: 'said' }], text: 'Lunch' })], { from: 'said2' }); assert.deepEqual(became(q, 'said2').made.map((r) => r.id), ['lunch']); const g = q.get('review1') as Happening; q.commit('meera', [{ ...g, when: at('2026-12-19', '09:00', 90) }], { from: 'said1' }); assert.deepEqual(became(q, 'said1').changed, ['review1']); });
test('Used: seven lines listed, two of them on the card, so five and the card of ten make the fifteen drawn', () => {
  const q = meera(); q.commit('meera', [H(at('2026-12-12', '21:00'), { id: 'regret', act: 'said', state: 'done', text: 'I never regret an evening with Asha.' }), H(at(TODAY, '16:42'), { id: 'ans', act: 'answer', state: 'done', by: 'vidura', effects: ['review1', 'day:2026-12-19', 'nights', 'fund', 'k5', 'k8', 'regret'].map((thing) => ({ thing, kind: 'uses' as const })) })]);
  const u = used(q, 'ans'); assert.equal(u.ids.length, 7); assert.equal(u.card.length, 10); assert.equal(u.sent, 15); });
test('KnownAbout and Fact: the old wording is history and never used', () => { const k = known(s, 'amma'); assert.ok(names(k.now).includes('She gardens in pots on her balcony.') && !names(k.now).includes('She has a small garden.')); assert.deepEqual(names(k.before), ['She has a small garden.']); });
test('Time: every minute once, the rest unseen; a week is 168 hours, or 167 when the clocks go forward', () => {
  const kind = (h: Happening) => h.effects.some((e) => e.thing === 'sleep') ? 'sleep' : h.effects.some((e) => e.thing === '10k') ? 'exercise' : h.effects.some((e) => e.thing === 'deep') ? 'work' : undefined, l = ledger(s, '2026-12-14', '2026-12-20', IST, kind, ['sleep', 'exercise', 'work']); assert.equal(l.total, 168 * 60); assert.equal(l.sleep + l.exercise + l.work + l.unseen, l.total); assert.ok(l.unseen > 0);
  assert.equal(ledger(s, '2027-03-22', '2027-03-28', 'Europe/London', kind, ['sleep']).total, 167 * 60);
});
test('PlanWeek: Sunday evening. Nothing overlaps, nothing is late, at most two new things a day, and the two hours that do not fit come back with a cost', () => {
  const q = meera(), W = { s: q, now: instant('2026-12-20T19:05', IST), zone: IST, me: 'meera' }; q.commit('meera', ['electricity', 'review', 'flats', 'appraisal', 'cousins', 'call'].map((id) => ({ ...q.thing(id), state: 'done' as const })));
  const p = planWeek(W, '2026-12-21', '2026-12-27'); console.log('   ' + p.placed.map((x) => `${x.t.name} ${x.at.slice(5)} (${x.why.join(', ')})`).join('\n   ') + '\n   out: ' + p.out.map((o) => o.t.name + ': ' + o.ways.map((f) => f.label + ' costs ' + f.costs.map((c) => `${c.k} ${'name' in c ? c.name : ''}`).join(' + ')).join(' | ')).join('; '));
  assert.equal(p.placed.length, 6); assert.deepEqual(p.out.map((o) => o.t.name), ['Investment proofs']); assert.ok(p.out[0].ways.length > 0);
  const c = q.commit('vidura', p.does, { say: 'Six placed' }); for (const h of p.does) if (h.thing && q.thing(h.thing).due) assert.ok(h.when.day <= q.thing(h.thing).due!.day); assert.deepEqual(q.undo(c.at, 'meera').kept, []);
});
test('next week, tasks without a day: the rule gives seven where the screen draws five', () => { assert.deepEqual(names(noDay(s, 'meera', TODAY)).sort(), ['Book the dentist', 'Book the flights', 'Book the stay', 'Gift for Amma', 'Investment proofs', 'Passport form', 'Tell the cousins']); assert.equal(ASK.length, 50); });
test('PlanWeek, two weeks ahead: a way is weighed against what stands on that day, however far it is', () => {
  const q = meera(), W = { s: q, now: instant('2026-12-17T16:40', IST), zone: IST, me: 'meera' }, seen = planWeek(W, '2026-12-28', '2027-01-03').out.concat(planWeek(W, '2026-12-21', '2026-12-27').out).flatMap((o) => o.ways); assert.ok(seen.length);
  for (const f of seen) { const n = f.does.find((h) => h.id.startsWith('new:'))!, far = weigh({ ...W, horizon: 60 }, { label: '', add: [{ name: n.text!, when: n.when, into: 'proofs' }] }); assert.deepEqual(f.costs.map((c) => 'id' in c ? c.id : c.k).sort(), far.costs.map((c) => 'id' in c ? c.id : c.k).sort(), n.when.start); }
});
